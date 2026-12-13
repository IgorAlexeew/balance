import { useId, type ComponentProps } from 'react'
import { PaperSurface } from './paper-surface'

export function Skeleton(props: ComponentProps<'div'>) {
  const seed = useId()
  return (
    <div data-slot="skeleton" aria-hidden="true" {...props}>
      <PaperSurface seed={seed} hover={false} />
      <svg viewBox="0 0 196 34" preserveAspectRatio="xMinYMid meet" focusable="false">
        <path d="M4 10Q32 5 79 9t72-2m-147 18q52-3 87 0t89-4" pathLength="1" />
      </svg>
    </div>
  )
}
