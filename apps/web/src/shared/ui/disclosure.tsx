import type { ComponentProps } from 'react'

/** Let the closing row finish its ink transition without taking the next Tab or tap. */
export function Disclosure({ onToggle, ...props }: ComponentProps<'details'>) {
  return (
    <details
      {...props}
      onToggle={(event) => {
        const panel = event.currentTarget
        for (const body of panel.querySelectorAll<HTMLElement>(':scope > :not(summary)')) {
          body.inert = !panel.open
        }
        onToggle?.(event)
      }}
    />
  )
}
