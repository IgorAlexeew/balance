import type { FocusEvent } from 'react'

// A looping focus scope wraps from the last control to the first with
// preventScroll. Reveal the focused control even on a short, scrolled sheet.
export function revealFocus({ target, currentTarget }: FocusEvent<HTMLElement>) {
  if (
    !currentTarget.contains(target) ||
    !target.matches(':focus-visible:is(a, button, summary, input, textarea)')
  )
    return
  const control = target.closest('label') ?? target
  control.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
}
