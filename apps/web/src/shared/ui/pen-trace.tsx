import { useLayoutEffect, useRef } from 'react'
import { bindBrush, brushDashes, brushOffset } from '@/shared/lib/brush'

/** Draw one path or a sequence of strokes. All parts share a single interruptible brush. */
export function PenTrace({ d, color, width }: { d: string | string[]; color?: string; width?: number }) {
  const ref = useRef<SVGGElement>(null)
  const strokes = typeof d === 'string' ? [d] : d
  useLayoutEffect(() => {
    const group = ref.current!
    const paths = Array.from(group.children)
    // The label keeps the page marker. Its icon can take another stroke
    // when the pointer or keyboard returns to the current page.
    return bindBrush(
      group,
      (segments) => {
        paths.forEach((path, index) => {
          path.setAttribute('stroke-dasharray', brushDashes(segments, index, paths.length))
        })
      },
      ':focus-visible,[aria-expanded=true]',
    )
  }, [strokes.length])
  return (
    <g ref={ref} stroke={color ?? 'currentColor'} strokeWidth={width} strokeLinecap="round" fill="none">
      {strokes.map((line, index) => (
        <path
          key={index}
          d={line}
          pathLength="1"
          strokeDashoffset={brushOffset}
          strokeDasharray={brushDashes([])}
        />
      ))}
    </g>
  )
}
