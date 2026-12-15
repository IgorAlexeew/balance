import type { ComponentProps } from 'react'
import { WritingRule } from './writing-rule'

export function Textarea({ ...props }: ComponentProps<'textarea'>) {
  return (
    <span className="pen-field" data-kind="paragraph">
      <WritingRule />
      <textarea data-slot="textarea" {...props} />
    </span>
  )
}
