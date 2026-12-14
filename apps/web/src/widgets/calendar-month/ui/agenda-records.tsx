import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { animateUnlessReduced } from '@/shared/lib/motion'

const ease = 'cubic-bezier(.17,.61,.26,1)'
const feather = 'linear-gradient(to bottom, black calc(100% - 32px), transparent)'

function writeRow(row: Element, delay: number) {
  const edge = row.querySelector('.paper-face')
  const mark = row.querySelector('.event-slash, .due-mark')
  if (edge) {
    animateUnlessReduced(
      edge,
      { strokeDasharray: ['1.02 2', '1.02 2'], strokeDashoffset: [1.03, 0] },
      {
        duration: 275,
        delay,
        easing: ease,
        fill: 'backwards',
      },
    )
  }
  if (mark) {
    const shape = mark.classList.contains('due-mark')
      ? ['polygon(5% 1%,95% 0,100% 1%,50% 0,0% 1%)', 'polygon(5% 1%,95% 0,100% 100%,50% 71%,0% 100%)']
      : ['inset(0 0 100%)', 'inset(0 0 0%)']
    animateUnlessReduced(
      mark,
      { clipPath: shape },
      {
        duration: 205,
        delay,
        easing: ease,
        fill: 'backwards',
      },
    )
  }
  animateUnlessReduced(row, { opacity: [0.34, 1] }, { duration: 160, delay, easing: ease, fill: 'backwards' })
}

// Track the resting size separately. A second selection starts at the current
// visible edge without stretching the drawings or clipping keyboard focus.
export function AgendaRecords({
  className,
  loading,
  children,
}: {
  className: string
  loading: boolean
  children: ReactNode
}) {
  const inner = useRef<HTMLDivElement>(null)
  const previous = useRef<{ width: number; height: number; rows: Map<Element, string> } | null>(null)
  const resize = useRef<Animation | null>(null)
  useLayoutEffect(() => {
    const list = inner.current!
    const observer = new ResizeObserver(() => {
      if (!previous.current) return
      const { width, height } = list.getBoundingClientRect()
      previous.current.width = width
      previous.current.height = height
    })
    observer.observe(list)
    return () => {
      observer.disconnect()
      resize.current?.cancel()
    }
  }, [])
  useLayoutEffect(() => {
    const list = inner.current!
    const holder = list.parentElement!
    if (loading) {
      previous.current = null
      resize.current?.cancel()
      return
    }
    const last = previous.current
    const { width, height } = list.getBoundingClientRect()
    const rows = new Map(
      Array.from(list.children, (row) => [
        row,
        (row.textContent ?? '') + (row.getAttribute('data-color') ?? ''),
      ]),
    )
    previous.current = { width, height, rows }
    if (!last || last.width !== width) return
    let delay = 0
    for (const [row, value] of rows) {
      if (last.rows.get(row) === value) continue
      writeRow(row, delay)
      delay += 20
      if (delay >= 100) break
    }
    if (last.height === height) return
    const from = resize.current?.playState === 'running' ? holder.getBoundingClientRect().height : last.height
    resize.current?.cancel()
    resize.current = animateUnlessReduced(
      holder,
      {
        ...(height > from && {
          offset: [0, 0.85, 1],
          maskImage: [feather, feather],
          maskSize: ['100% 100%', '100% 100%', '100% calc(100% + 40px)'],
        }),
        height: [from + 'px', height + 'px'],
        overflow: ['clip', 'clip'],
        overflowClipMargin: ['6px', '6px'],
      },
      { duration: height < from ? 185 : 255, easing: ease },
    )
  })
  return (
    <div onFocusCapture={() => resize.current?.finish()}>
      <div ref={inner} className={className} aria-busy={loading}>
        {children}
      </div>
    </div>
  )
}
