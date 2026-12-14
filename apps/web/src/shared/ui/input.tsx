import { useId, type ComponentProps } from 'react'
import { Clock } from './pen-icons'
import { PaperSurface } from './paper-surface'

export function Input({ ...props }: ComponentProps<'input'>) {
  const id = useId()
  return (
    <span className="pen-field" data-kind={props.type ?? 'text'}>
      <PaperSurface seed={props.id || id} hover={false} />
      <input data-slot="input" {...props} />
      {props.type === 'time' && <Clock />}
    </span>
  )
}
