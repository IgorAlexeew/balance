import { PaperSurface } from './paper-surface'
import * as React from 'react'
import { Slot } from 'radix-ui'

type ButtonProps = React.ComponentProps<'button'> & {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
  size?: 'default' | 'xs' | 'sm' | 'lg' | 'icon' | 'icon-xs' | 'icon-sm' | 'icon-lg'
  asChild?: boolean
}

function Button({
  className,
  variant = 'default',
  size = 'default',
  children,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button'
  const id = React.useId()

  return (
    <Comp
      data-slot="button"
      data-pen-button=""
      data-variant={variant}
      data-size={size}
      className={className}
      {...props}
    >
      <PaperSurface seed={props.id || id} hover={!props.disabled} />
      {asChild ? <Slot.Slottable>{children}</Slot.Slottable> : children}
    </Comp>
  )
}

/** Keep the point of retry when a form is saving, including submission with Enter in a field. */
export function SubmitButton({
  busy,
  children,
  ...props
}: Omit<ButtonProps, 'asChild' | 'type' | 'ref' | 'onClick'> & { busy: boolean }) {
  const ref = React.useRef<HTMLButtonElement>(null)
  React.useLayoutEffect(() => {
    const button = ref.current
    if (!busy || !button) return
    const focused = document.activeElement
    if (focused === document.body || button.form?.contains(focused)) {
      button.focus({ preventScroll: true })
    }
  }, [busy])
  return (
    <Button
      {...props}
      type="submit"
      ref={ref}
      aria-busy={busy}
      aria-disabled={busy || undefined}
      onClick={(event) => {
        if (busy) event.preventDefault()
      }}
    >
      <span className="submit-caption">{children}</span>
    </Button>
  )
}

export { Button }
