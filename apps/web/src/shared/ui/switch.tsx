import type { ComponentProps } from 'react'
import { Switch as SwitchPrimitive } from 'radix-ui'

export function Switch({
  size = 'default',
  ...props
}: ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: 'sm' | 'default'
}) {
  return (
    <SwitchPrimitive.Root data-slot="switch" data-size={size} {...props}>
      <svg className="switch-rail" viewBox="0 0 56 32" aria-hidden="true">
        <path d="M17 2.4 39 2c10-.4 15.4 5.4 15 14S48.5 29.7 39 29.5l-22 .6C7 30.4 2.3 24.7 2 16.4S7.5 2.3 17 2.4Z" />
      </svg>
      <SwitchPrimitive.Thumb data-slot="switch-thumb">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M12.6 1.2C26 .6 26.4 22.8 12.7 23-2 23-3.1 1.4 12.6 1.2Z" />
          <path className="switch-tick" d="m6.6 12.2 4.1 4.3 7-9" />
        </svg>
      </SwitchPrimitive.Thumb>
    </SwitchPrimitive.Root>
  )
}
