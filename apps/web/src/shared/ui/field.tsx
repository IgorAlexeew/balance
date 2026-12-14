import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'
import { Label } from './label'
import { Separator } from './separator'

export function FieldSet({ className, ...props }: ComponentProps<'fieldset'>) {
  return <fieldset data-slot="field-set" className={cn('flex flex-col gap-4', className)} {...props} />
}

export function FieldLegend({
  variant = 'legend',
  ...props
}: ComponentProps<'legend'> & { variant?: 'legend' | 'label' }) {
  return <legend data-slot="field-legend" data-variant={variant} {...props} />
}

export function FieldGroup({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="field-group"
      className={cn('@container/field-group flex w-full flex-col', className)}
      {...props}
    />
  )
}

export function Field({
  orientation = 'vertical',
  className,
  ...props
}: ComponentProps<'div'> & { orientation?: 'horizontal' | 'vertical' | 'responsive' }) {
  const horizontal = orientation === 'horizontal'
  return (
    <div
      role="group"
      data-slot="field"
      data-orientation={orientation}
      className={cn(
        'flex min-w-0 w-full',
        horizontal ? 'items-center' : 'flex-col',
        orientation === 'responsive' && '@md/field-group:flex-row @md/field-group:items-center',
        className,
      )}
      {...props}
    />
  )
}

export function FieldContent({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="field-content"
      className={cn('flex min-w-0 flex-1 flex-col gap-1.5', className)}
      {...props}
    />
  )
}

export function FieldLabel(props: ComponentProps<typeof Label>) {
  return <Label data-slot="field-label" {...props} />
}

export function FieldTitle({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="field-label"
      className={cn('flex items-center gap-2 leading-snug', className)}
      {...props}
    />
  )
}

export function FieldDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p data-slot="field-description" className={cn('text-muted-foreground', className)} {...props} />
}

export function FieldSeparator({ children, className, ...props }: ComponentProps<'div'>) {
  return (
    <div data-slot="field-separator" className={cn('relative -my-2 h-5', className)} {...props}>
      <Separator className="absolute inset-0 top-1/2" />
      {children && (
        <span
          data-slot="field-separator-content"
          className="relative mx-auto block w-fit bg-background px-2 text-muted-foreground"
        >
          {children}
        </span>
      )}
    </div>
  )
}

export function FieldError({
  children,
  errors = [],
  ...props
}: ComponentProps<'div'> & { errors?: Array<{ message?: string } | undefined> }) {
  const messages = [...new Set(errors.map((error) => error?.message).filter(Boolean))]
  const content =
    children ??
    (messages.length < 2 ? (
      messages[0]
    ) : (
      <ul className="ml-4 list-disc">
        {messages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    ))
  return (
    <div data-slot="field-error" {...props}>
      <div role={content ? 'alert' : undefined}>{content}</div>
    </div>
  )
}
