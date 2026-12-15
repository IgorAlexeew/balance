import type { ComponentProps } from 'react'
import { WritingRule } from './writing-rule'

export function Input({ ...props }: ComponentProps<'input'>) {
  return (
    <span className="pen-field" data-kind={props.type ?? 'text'}>
      <WritingRule />
      <input data-slot="input" {...props} />
    </span>
  )
}
