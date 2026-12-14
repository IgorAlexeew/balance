import { useLayoutEffect, useRef } from 'react'
import { cn } from '@/shared/lib/cn'
import { animateUnlessReduced } from '@/shared/lib/motion'

type InkTextProps = {
  children: string | number
  align?: 'start' | 'center' | 'end'
  reverse?: boolean
  className?: string
}

// An uneven tip crosses the full-size letters without moving the label.
function stroke(x: number, direction: number) {
  const edge = (dx: number) => `${x + dx * direction}%`
  return `polygon(${edge(-42)} -20%, ${edge(-2)} -20%, ${edge(0)} 8%, ${edge(4)} 24%, ${edge(1)} 33%, ${edge(6)} 43%, ${edge(0)} 54%, ${edge(2)} 63%, ${edge(-4)} 71%, ${edge(0)} 86%, ${edge(-7)} 120%, ${edge(-50)} 120%, ${edge(-43)} 68%, ${edge(-46)} 50%)`
}

/** Apply fresh ink to a changed label. Never splice old and new dates, times or amounts. */
export function InkText({ children, align = 'start', reverse = false, className }: InkTextProps) {
  const value = String(children)
  const previous = useRef(value)
  const strokeRef = useRef<HTMLSpanElement>(null)
  const running = useRef<Animation | null>(null)
  useLayoutEffect(() => () => running.current?.cancel(), [])
  useLayoutEffect(() => {
    if (previous.current === value) return
    previous.current = value
    // Holding down an arrow key updates the text immediately. Let the active
    // pass finish on those letters instead of restarting it on every keystroke.
    if (running.current?.playState === 'running') return
    const direction = reverse ? -1 : 1
    running.current = animateUnlessReduced(
      strokeRef.current!,
      {
        clipPath: [stroke(reverse ? 110 : -10, direction), stroke(reverse ? -52 : 152, direction)],
        opacity: [1, 1],
      },
      { duration: 270, easing: 'cubic-bezier(.15,.43,.33,.96)' },
    )
  }, [value, reverse])

  return (
    <span className={cn('ink-text', className)} data-align={align}>
      {value}
      <span ref={strokeRef} aria-hidden="true" inert data-fresh-ink={value} />
    </span>
  )
}
