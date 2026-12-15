import * as React from 'react'
import { revealFocus } from '@/shared/lib/reveal-focus'
import { cn } from '@/shared/lib/cn'
import { DrawnCross, XIcon } from '@/shared/ui/pen-icons'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { toast } from 'sonner'
import { dismissReceipts } from './sonner'

import { Button } from '@/shared/ui/button'
import { PaperSurface } from './paper-surface'

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn('fixed inset-0 z-50', className)}
      {...props}
    />
  )
}

/** A controlled dialog can open from any button. Record it before an autoFocus input mounts.
 * Radix gets the first chance to return focus to an explicit Trigger. */
export function useDialogFocus() {
  const opener = React.useRef<HTMLElement | null>(null)
  const rememberOpener = React.useCallback((overlay: HTMLDivElement | null) => {
    if (!overlay || opener.current?.isConnected) return
    const active = overlay.ownerDocument.activeElement
    if (active instanceof HTMLElement && active !== overlay.ownerDocument.body) opener.current = active
  }, [])
  function restoreFocus() {
    const target = opener.current
    opener.current = null
    if (!target) return
    queueMicrotask(() => {
      const doc = target.ownerDocument
      if (target.isConnected && doc.activeElement === doc.body) target.focus({ preventScroll: true })
    })
  }
  return { rememberOpener, restoreFocus }
}

function revealDialogFocus(event: React.FocusEvent<HTMLDivElement>) {
  const field = event.target.closest<HTMLElement>(
    '[data-slot="field"][data-invalid="true"],.step-fields > div:has([role="alert"])',
  )
  if (field) field.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  else revealFocus(event)
}

// Follow the expanding fields only until they fit. This keeps the summary
// still on tall sheets and yields immediately to Tab or a manual scroll.
function revealDialogOptions({ target, currentTarget }: React.MouseEvent<HTMLDivElement>) {
  const summary = target instanceof Element ? target.closest('summary') : null
  const panel = summary?.parentElement
  const fields = summary?.nextElementSibling
  if (!(panel instanceof HTMLDetailsElement) || panel.open || !fields || !currentTarget.contains(panel))
    return

  const interrupt = new AbortController()
  function stop() {
    resize.disconnect()
    interrupt.abort()
  }
  const resize = new ResizeObserver(() => {
    if (!panel.isConnected || !panel.open || fields.matches(':focus-within')) return stop()
    panel.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    if (fields.clientHeight >= fields.scrollHeight) stop()
  })
  for (const type of ['pointerdown', 'wheel', 'keydown']) {
    currentTarget.addEventListener(type, stop, { passive: true, signal: interrupt.signal })
  }
  resize.observe(panel)
}

/** Only the contents scroll. The paper and the edge of the sheet stay in place. */
export function DialogPaper({ children }: { children: React.ReactNode }) {
  const seed = React.useId()
  // A receipt from the preceding save must not cover the new sheet's close
  // button. Keep errors and any notification which still offers an action.
  React.useEffect(dismissReceipts, [])
  return (
    <>
      <PaperSurface seed={seed} shape="sheet" hover={false} />
      <div className="dialog-scroll" onFocusCapture={revealDialogFocus} onClickCapture={revealDialogOptions}>
        {children}
      </div>
    </>
  )
}

/** Closing a notification must leave the interrupted form or timer in place. */
export function keepOpenOnToast(event: Event) {
  if (event.target instanceof Element && event.target.closest('[data-sonner-toast]')) {
    event.preventDefault()
  }
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
}) {
  const { rememberOpener, restoreFocus } = useDialogFocus()
  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay ref={rememberOpener} />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        onCloseAutoFocus={restoreFocus}
        onInteractOutside={keepOpenOnToast}
        className={cn('dialog-sheet sm:max-w-lg', className)}
        {...props}
      >
        <DialogPaper>
          {children}
          {showCloseButton && (
            <DialogPrimitive.Close data-slot="dialog-close">
              <DrawnCross />
              <span className="sr-only">Закрыть</span>
            </DialogPrimitive.Close>
          )}
        </DialogPaper>
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="dialog-header" className={className} {...props} />
}

type ShowError = (error: Error | null) => boolean

/** Keep the error inside the active focus trap. A late reply to an already
 * closed editor (or an action without a form) still reaches the global toast. */
export function useDialogError() {
  const notice = React.useRef<ShowError>(null)
  function onError(error: Error) {
    if (!notice.current?.(error)) toast.error(error.message)
  }
  return {
    onError,
    onMutate: () => {
      notice.current?.(null)
    },
    message: <DialogNotice ref={notice} />,
  }
}

function DialogNotice({ ref }: { ref: React.Ref<ShowError> }) {
  const [error, show] = React.useState<Error | null>(null)
  const note = React.useRef<HTMLDivElement>(null)
  React.useImperativeHandle(
    ref,
    () => (value) => {
      // Radix keeps the editor mounted while its closing stroke is playing.
      if (!note.current?.closest('.dialog-sheet[data-state=open]')) return false
      show(value)
      return true
    },
    [],
  )
  React.useLayoutEffect(() => {
    if (!error) return
    const footer = note.current?.closest('[data-slot=dialog-footer]')
    const scroller = footer?.closest('.dialog-scroll')
    if (!footer || !scroller) return
    const reveal = () => footer.scrollIntoView({ block: 'nearest' })
    reveal()
    // Rotation or the on-screen keyboard can leave the entire form
    // scrollable. Keep retry beside the error until focus leaves the footer.
    const observer = new ResizeObserver(() => {
      if (footer.contains(document.activeElement)) reveal()
    })
    observer.observe(scroller)
    return () => observer.disconnect()
  }, [error])
  if (!error) return <div ref={note} hidden />
  return (
    <div className="dialog-notice" ref={note}>
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path fill="#ffc1cd" d="M1 18C.6-2 34-4 31 16c-1 9-7 15-17 14C4 29 1 24 1 18Z" />
        <path
          pathLength="1"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="3.3"
          d="M17 8l-1.6 10m-.6 5v.45"
        />
      </svg>
      <span role="alert">{error.message}</span>
      <button
        type="button"
        aria-label="Закрыть сообщение об ошибке"
        onClick={(event) => {
          event.currentTarget.form
            ?.querySelector<HTMLButtonElement>('[type=submit]')
            ?.focus({ preventScroll: true })
          show(null)
        }}
      >
        <XIcon />
      </button>
    </div>
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  showCloseButton?: boolean
}) {
  return (
    <div data-slot="dialog-footer" className={className} {...props}>
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">Закрыть</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title data-slot="dialog-title" className={className} {...props} />
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
