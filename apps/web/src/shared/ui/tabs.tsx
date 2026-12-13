import type { ComponentProps } from 'react'
import { Tabs as TabsPrimitive } from 'radix-ui'
import { BrushLabel } from './paper-surface'

export function Tabs(props: ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" {...props} />
}

export function TabsList({
  variant = 'default',
  ...props
}: ComponentProps<typeof TabsPrimitive.List> & { variant?: 'default' | 'line' }) {
  return <TabsPrimitive.List data-slot="tabs-list" data-variant={variant} {...props} />
}

export function TabsTrigger({ children, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger data-slot="tabs-trigger" {...props}>
      <BrushLabel>{children}</BrushLabel>
    </TabsPrimitive.Trigger>
  )
}

export function TabsContent(props: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content data-slot="tabs-content" {...props} />
}
