import { useId, useLayoutEffect, useRef, useState } from 'react'
import { animateUnlessReduced } from '@/shared/lib/motion'
import { BrushLabel } from '@/shared/ui/paper-surface'
import { ChevronDown } from '@/shared/ui/pen-icons'

/** Leave room for the clock and its actions when a title spans many lines. */
export function BookTitle({ title }: { title: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  const id = useId()
  const previousHeight = useRef(0)
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)
  useLayoutEffect(() => {
    const heading = ref.current!
    const observer = new ResizeObserver(() => {
      const lineHeight = parseFloat(getComputedStyle(heading).lineHeight)
      setOverflows(heading.scrollHeight > lineHeight * 3.5)
    })
    observer.observe(heading)
    return () => observer.disconnect()
  }, [title])
  useLayoutEffect(() => {
    const heading = ref.current!
    if (!previousHeight.current) return
    const reveal = animateUnlessReduced(
      heading,
      {
        height: [previousHeight.current + 'px', heading.getBoundingClientRect().height + 'px'],
        overflow: ['clip', 'clip'],
        webkitLineClamp: ['unset', 'unset'],
      },
      { duration: 245, easing: 'cubic-bezier(.16,.59,.28,1)' },
    )
    previousHeight.current = 0
    return () => reveal?.cancel()
  }, [expanded])
  return (
    <>
      <h1
        ref={ref}
        id={id}
        tabIndex={-1}
        data-long={title.length > 34}
        data-folded={!expanded && (title.length > 34 || overflows)}
      >
        {title}
      </h1>
      {overflows ? (
        <div className="book-fold">
          <div className="book-swash" />
          <button
            type="button"
            aria-controls={id}
            aria-expanded={expanded}
            onClick={() => {
              previousHeight.current = ref.current!.getBoundingClientRect().height
              setExpanded(!expanded)
            }}
          >
            <BrushLabel>{expanded ? 'Свернуть' : 'Показать целиком'}</BrushLabel>
            <ChevronDown />
          </button>
        </div>
      ) : (
        <div className="book-swash" />
      )}
    </>
  )
}
