import * as React from 'react'
import { cn } from '@/shared/lib/cn'
import { XIcon } from '@/shared/ui/pen-icons'
import { Dialog as DialogPrimitive } from 'radix-ui'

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

function revealInvalidField(event: React.FocusEvent<HTMLDivElement>) {
  const field = event.target.closest<HTMLElement>(
    '[data-slot="field"][data-invalid="true"],.step-fields > div:has([role="alert"])',
  )
  field?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

/** The painted corners live on the sheet. Scrolling the fields never moves or stretches them. */
export function DialogPaper({ children }: { children: React.ReactNode }) {
  const seed = React.useId()
  return (
    <>
      <PaperSurface seed={seed} hover={false} />
      <div aria-hidden="true" className="dialog-corners">
        <svg viewBox="0 0 170 72">
          <path
            filter="url(#cover-grain)"
            fill="#c4e8f8"
            d="M-20-15H165c-8 15-30 22-55 21-31-2-54 5-76 21C15 39 5 60-17 67Z"
          />
        </svg>
        <svg viewBox="350 292 150 68">
          <path
            filter="url(#cover-grain)"
            fill="#ffd2de"
            d="M524 308C492 312 474 336 450 340C412 346 385 340 353 363L350 380H522Z"
          />
        </svg>
      </div>
      <div className="dialog-scroll" onFocusCapture={revealInvalidField}>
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
              <XIcon />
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
