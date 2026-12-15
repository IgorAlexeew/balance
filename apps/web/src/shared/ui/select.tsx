import { attachMenuExit } from './menu-exit'
import { aimMenuHatch } from './menu-hatch'
import { PaperSurface } from './paper-surface'
import * as React from 'react'
import { cn } from '@/shared/lib/cn'
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from '@/shared/ui/pen-icons'
import { Select as SelectPrimitive } from 'radix-ui'

function Select({ ...props }: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root data-slot="select" {...props} />
}

function SelectGroup({ ...props }: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />
}

function SelectValue({ ...props }: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />
}

function SelectTrigger({
  className,
  size = 'default',
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & {
  size?: 'sm' | 'default'
}) {
  return (
    <SelectPrimitive.Trigger data-slot="select-trigger" data-size={size} className={className} {...props}>
      <PaperSurface seed={props.id ?? 'select'} />
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDownIcon className="size-4" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

// The menu has room for a small ink mark in each margin. Keep the viewport
// at its full height while a swipe, keyboard focus or resize changes the edges.
function watchMenuEdges(viewport: HTMLDivElement | null) {
  const menu = viewport?.closest('[data-slot="select-content"]')
  if (!viewport || !menu) return
  const mark = () => {
    const { scrollTop, scrollHeight, clientHeight } = viewport
    menu.toggleAttribute('data-more-above', scrollTop > 1)
    menu.toggleAttribute('data-more-below', scrollHeight - clientHeight - scrollTop > 1)
  }
  const size = new ResizeObserver(mark)
  size.observe(viewport)
  viewport.addEventListener('scroll', mark, { passive: true })
  return () => {
    size.disconnect()
    viewport.removeEventListener('scroll', mark)
  }
}

function SelectContent({
  className,
  children,
  position = 'popper',
  align = 'center',
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content> & { 'aria-label': string }) {
  return (
    <SelectPrimitive.Portal>
      {/* The portal sits outside the field's dialog. Keep the active list
          discoverable by landmark and name it after the field. */}
      <section aria-label="Варианты выбора" className="empty:hidden">
        <SelectPrimitive.Content
          ref={attachMenuExit}
          data-slot="select-content"
          className={className}
          position={position}
          align={align}
          sideOffset={5}
          collisionPadding={10}
          {...props}
        >
          <PaperSurface seed="options" hover={false} />
          <span className="select-edges" aria-hidden="true" />
          {/* A native viewport keeps its scroll position during a fast touch swipe. */}
          <SelectPrimitive.Viewport
            onPointerOver={aimMenuHatch}
            ref={watchMenuEdges}
            data-slot="select-viewport"
          >
            {children}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </section>
    </SelectPrimitive.Portal>
  )
}

function SelectLabel(props: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return <SelectPrimitive.Label data-slot="select-label" {...props} />
}

function SelectItem({ children, ...props }: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item data-slot="select-item" {...props}>
      <span data-slot="select-item-indicator" className="absolute right-3 flex items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-4" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText data-slot="select-item-text">{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({ className, ...props }: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn('pointer-events-none -mx-1 my-1 h-px bg-border', className)}
      {...props}
    />
  )
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn('flex cursor-default items-center justify-center py-1', className)}
      {...props}
    >
      <ChevronUpIcon className="size-4" />
    </SelectPrimitive.ScrollUpButton>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn('flex cursor-default items-center justify-center py-1', className)}
      {...props}
    >
      <ChevronDownIcon className="size-4" />
    </SelectPrimitive.ScrollDownButton>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
