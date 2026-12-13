import { useId } from 'react'
import type { CalendarEventDTO } from '@balance/contracts'
import { EVENT_COLOR_CLASSES } from '@/entities/event'

/** Настольный календарь с глянцевыми кольцами и обведённым днём. */
export function Datebook() {
  const id = useId()
  const paint = (name: string) => 'url(#' + id + name + ')'
  return (
    <svg className="datebook" viewBox="0 0 170 140" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id + 'edge'} x2=".24" y2="1">
          <stop stopColor="#279dca" />
          <stop offset=".74" stopColor="#09618d" />
          <stop offset="1" stopColor="#023c64" />
        </linearGradient>
        <linearGradient id={id + 'top'} x2=".12" y2="1">
          <stop stopColor="#d2fbff" />
          <stop offset=".12" stopColor="#69ddff" />
          <stop offset=".6" stopColor="#16b8f1" />
          <stop offset="1" stopColor="#0289cb" />
        </linearGradient>
        <linearGradient id={id + 'page'} x2=".35" y2="1">
          <stop stopColor="#a1d9e8" />
          <stop offset=".38" stopColor="#fff" />
          <stop offset=".91" stopColor="#f4fbff" />
          <stop offset="1" stopColor="#cce9f7" />
        </linearGradient>
        <linearGradient id={id + 'coral'} x2=".42" y2="1">
          <stop stopColor="#b81754" />
          <stop offset=".32" stopColor="#fa4b83" />
          <stop offset=".48" stopColor="#ff93ac" />
          <stop offset=".92" stopColor="#f83d7a" />
          <stop offset="1" stopColor="#bd1657" />
        </linearGradient>
        <radialGradient id={id + 'shadow'}>
          <stop stopColor="#0d365e" stopOpacity=".4" />
          <stop offset="1" stopColor="#164666" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="93" cy="122" rx="72" ry="12" fill={paint('shadow')} transform="rotate(-4 93 122)" />
      <g transform="rotate(-7 84 78)" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M37 24Q30 24 30 34L19 111Q17 122 30 122L142 122Q151 122 148 111L134 34Q132 23 122 24Z"
          fill={paint('edge')}
          stroke="#084d73"
          strokeWidth="2"
        />
        <path d="M126 32L140 115H108Z" fill="#083b5c" />
        <path
          d="M33 35L23 110Q22 118 31 118L117 118Q127 118 128 110L133 33"
          fill="#8fc8e3"
          stroke="#156589"
          strokeWidth="1.7"
        />
        <path d="M27 113Q61 116 119 114M28 110Q66 113 118 111" fill="none" stroke="#fff" strokeWidth="1.7" />
        <path
          d="M33 34Q34 25 44 24H123Q135 24 134 34L126 98Q125 112 112 112Q69 112 31 109Q23 109 24 102Z"
          fill={paint('page')}
          stroke="#125875"
          strokeWidth="1.7"
        />
        <path
          d="M31 51L33 32Q34 24 44 24H124Q136 24 134 35L132 51Q77 50 31 51Z"
          fill={paint('top')}
          stroke="#087eab"
          strokeWidth="1.7"
        />
        <path
          d="M35 41Q35 28 44 28L117 27.5"
          stroke="#f6feff"
          strokeOpacity=".8"
          fill="none"
          strokeWidth="2"
        />
        <path d="M39 54Q76 53 130 54" stroke="#9bc2d3" strokeOpacity=".7" fill="none" />
        {[55, 85, 114].map((x) => (
          <g key={x} transform={'translate(' + x + ' 0)'}>
            <ellipse cx="-3" cy="37" rx="7" ry="5" fill="#04638b" />
            <path d="M4 23C6 10-10 9-9 24Q-9 34-3 36" stroke="#8f1d4d" strokeWidth="10" fill="none" />
            <path d="M4 22C6 10-10 9-9 24Q-9 34-3 36" stroke={paint('coral')} strokeWidth="7.5" fill="none" />
            <path d="M1 15Q-10 12-10 25m1 4 .8 1.5" stroke="#fff" strokeWidth="2.1" fill="none" />
          </g>
        ))}
        {[63, 79, 95].map((y, row) => (
          <g key={y} transform={'translate(' + -2 * row + ' ' + y + ') skewX(-5)'}>
            {[42, 59, 76, 93, 110].map((x, col) => (
              <path
                key={x}
                d={'M' + (x - 3) + ' -4q-3 .2-2 7 0 2 7 1 4 0 3-6 0-3-8-2Z'}
                fill={col === 3 && row === 1 ? '#ee4976' : col === 4 ? '#f5b5c2' : '#58a7cc'}
              />
            ))}
          </g>
        ))}
        <path
          d="M98 68C82 65 74 79 82 87Q90 93 101 85C109 79 103 66 90 69"
          fill="none"
          stroke="#ef4b7f"
          strokeWidth="3.5"
        />
      </g>
      <path
        d="m19 49-9-5m9-7-6-10m16 2-1-12"
        stroke="#ee7189"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M147 66q2 12 12 12-11 2-12 13-1-11-11-13 9-1 11-12M156 55q0 6 6 7-5 0-6 7-1-7-6-7 5-1 6-7"
        fill="#fff"
        stroke="#70bcd9"
        strokeWidth="1"
      />
    </svg>
  )
}

export function DayNumber({ day, today }: { day: number; today: boolean }) {
  return (
    <span className="date-number">
      {day}
      {today && (
        <svg viewBox="0 0 52 50" fill="none" stroke="#eb6887" strokeLinecap="round" aria-hidden="true">
          <path strokeWidth="2.4" d="M37 4C23-3 2 7 2 25c0 14 12 23 25 23C42 48 52 36 49 20 47 8 37 2 26 3" />
          <path strokeWidth="1.25" d="M3 32C0 21 5 11 15 6m20 40c8-2 14-7 15-16" />
        </svg>
      )}
    </span>
  )
}

export function DayMarks({ events, due = false }: { events: CalendarEventDTO[]; due?: boolean }) {
  const crowded = events.length > 3
  return (
    <span className="date-marks" aria-hidden="true">
      {events.slice(0, crowded ? 2 : 3).map((event) => (
        <i key={event.id} style={{ backgroundColor: EVENT_COLOR_CLASSES[event.color].hex }} />
      ))}
      {crowded && <i className="more-events" />}
      {due && <i className="due-mark" />}
    </span>
  )
}
