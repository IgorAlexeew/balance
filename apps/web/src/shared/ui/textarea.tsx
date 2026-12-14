import { useId, type ComponentProps } from 'react'
import { PaperSurface } from './paper-surface'

export function Textarea({ ...props }: ComponentProps<'textarea'>) {
  const id = useId()
  return (
    <span className="pen-field" data-kind="paragraph">
      <PaperSurface seed={props.id || id} hover={false} />
      <textarea data-slot="textarea" {...props} />
    </span>
  )
}
