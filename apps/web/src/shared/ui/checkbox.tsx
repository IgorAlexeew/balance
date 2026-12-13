import type { ComponentProps } from 'react'
import { Checkbox as CheckboxPrimitive } from 'radix-ui'

export function Checkbox(props: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root data-slot="checkbox" {...props}>
      <svg className="check-box" viewBox="0 0 28 28" aria-hidden="true">
        <path d="M7.2 3.6 20 3q5-.3 5.1 5.2l.6 11.6q.2 5.2-5 5.2l-12.5.4Q3 25.8 3 21l-.7-12Q2 3.8 7.2 3.6Z" />
      </svg>
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" forceMount>
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <path className="check-mark" pathLength="1" d="M6.7 14.4q2 2.5 5.3 5.4L23.8 6.3" />
          <path className="check-dash" d="M8 14.5 20 14" />
        </svg>
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}
