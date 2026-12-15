import { useLayoutEffect, useRef } from 'react'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { animateUnlessReduced } from '@/shared/lib/motion'
import { InkText } from '@/shared/ui/ink-text'
import type { AgendaDay } from '../model/agenda'
import { Datebook } from './datebook'

export function AgendaHeading({ day }: { day: AgendaDay }) {
  const header = useRef<HTMLElement>(null)
  const previous = useRef(day.key)
  useLayoutEffect(() => {
    if (previous.current === day.key) return
    previous.current = day.key
    // Trace over the printed strokes. Holding an arrow key keeps a single pass in flight.
    header.current!.querySelectorAll('.date-trace,.agenda-loop').forEach((line, i) => {
      if (line.getAnimations().length) return
      animateUnlessReduced(
        line,
        { strokeDashoffset: [1.06, 0, 0, -1.06], opacity: [1, 1, 1, 0] },
        { duration: 390, delay: i * 58, easing: 'cubic-bezier(.15,.55,.3,1)' },
      )
    })
  }, [day.key])

  return (
    <header className="agenda-heading" ref={header}>
      <h2 aria-live="polite" aria-atomic="true">
        <span className="agenda-number">
          <InkText align="center">{day.date.getDate()}</InkText>
          <svg viewBox="0 0 124 102" aria-hidden="true" fill="none" strokeLinecap="round">
            <path
              fill="url(#add-hatch)"
              d="M5 74q7 1 11-2 0 4 21 5l-8 1q36 5 78-7l-6 4 20-5-7 11 4 2-23 6 8 1Q54 103 9 89l6-3-13-5 7-3Z"
            />
            <path stroke="#76c0e0" strokeWidth="2.8" d="M11 76q32 10 101-3m-17 7 11-1" />
            <path
              className="date-trace"
              pathLength="1"
              stroke="#11628a"
              strokeWidth="3.3"
              d="M11 76q32 10 101-3"
            />
          </svg>
        </span>{' '}
        <span className="agenda-month">
          <InkText>{format(day.date, 'MMMM', { locale: ru })}</InkText>
          <small>
            <InkText>{format(day.date, 'EEEE', { locale: ru })}</InkText>
          </small>
        </span>
      </h2>
      <Datebook date={day.key} />
    </header>
  )
}

export function FreeDay() {
  return (
    <div className="agenda-empty">
      <svg viewBox="0 0 320 96" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path fill="#fff1bc" d="M169 55a29 29 0 0 1 58 2q-31-5-58-2" />
        <path
          stroke="#e9a324"
          strokeWidth="2.6"
          d="M171 50c2-31 50-31 54 1M197 16l1-8m19 13 5-7m9 20 8-4m-63-8-4-7m-6 17-11-3"
        />
        <path stroke="#eca72c" strokeWidth="1.25" d="m193 51 9-14m-1 14 9-14m-1 15 7-10m-1 11 4-6" />
        <path
          fill="url(#add-hatch)"
          d="M24 64C55 58 117 47 157 52c39-2 98-3 137 9l-12 5 11 2q-42 6-84 6l12 2q-46 6-99 1l4 4-37-4 9-2-26 1 5-4-52-5Z"
        />
        <path
          stroke="#66b0d1"
          strokeWidth="1.65"
          d="M36 56q62-8 106-6m16 2q71-7 122 3M132 71q34 4 74-1m18-3 20-3M82 66l21 1m74 15 32-2"
        />
        <path stroke="#12557c" strokeWidth="2.4" d="m78 44 31 16 24-19-28 9Z" fill="#bce8fa" />
        <path stroke="#12557c" strokeWidth="2.25" d="m80 44 20 3 12-10 21 4m-26 9 5-13 8 8" fill="#fff" />
        <path stroke="#e34e75" strokeWidth="2.25" d="m113 35 .5-15 17 3-17 7" fill="#ffb5c8" />
        <path stroke="#12557c" strokeWidth="2" d="M139 20q10 3 14-2M147 13q6 2 9-1" />
        <path
          className="wake"
          stroke="#1473a0"
          strokeWidth="2.6"
          pathLength="1"
          d="M23 63c27 2 33-7 54-3 33 8 49-7 72-1s45 5 73 1q14-3 37 2m18 1 17-2"
        />
      </svg>
      <p>На этот день планов нет</p>
    </div>
  )
}
