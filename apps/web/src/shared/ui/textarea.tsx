import { useId, type ComponentProps } from 'react'
import { PaperSurface } from './paper-surface'

export function Textarea({ ...props }: ComponentProps<'textarea'>) {
  const id = useId()
  return (
    <span className="pen-field" data-kind={'paragraph'}>
      <PaperSurface seed={props.id || id} hover={false} />
      <textarea data-slot="textarea" {...props} />
      <svg aria-hidden="true" className="focus-stroke" viewBox="0 0 400 8" preserveAspectRatio="none">
        <path d="M1 4C56 1 152 5 236 3S359 2 399 2L398 5C298 3 206 7 117 5Q44 4 2 6Z" />
      </svg>
    </span>
  )
}
