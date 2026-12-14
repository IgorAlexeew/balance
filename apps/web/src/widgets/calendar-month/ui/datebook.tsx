import type { CalendarEventDTO } from '@balance/contracts'
import { PenTrace } from '@/shared/ui/pen-trace'
import { EVENT_COLOR_CLASSES } from '@/entities/event'

const dateLoop = 'M82 71C76 66 64 70 63.5 81 63 96 87 94.2 86.8 80c0-6-4-10.2-11-10'

function Binding() {
  return (
    <>
      <path fill="#154969" d="M.8 39c-9 0-8-11 0-11 8-.4 9 10.1 0 11Z" />
      <path stroke="#982955" strokeWidth="10.6" d="M1 33C-1 20 2 10 9 10q5.7.1 6 12" />
      <path stroke="#fa648d" strokeWidth="7.5" d="M.5 31.7C-1 19 2 10 9 10q4.4.3 5.3 7.7" />
      <path stroke="#fff4fa" strokeWidth="2.7" d="M1 20q1.6-6.7 6.1-7.9" />
    </>
  )
}

export function Datebook({ date }: { date?: string }) {
  return (
    <svg
      className="datebook"
      viewBox="0 0 146 146"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform="rotate(-3.2 73 73)">
        <path
          stroke="#9cd0e5"
          strokeWidth="2.1"
          d="m23 134 8-10m1 11 8-11m.7 13 9-12m-1 12 10-12m-2 12 11-12m-1 13 11-14m-1 14 12-15m-4 14 12-14m-3 13 10-12m-2 10 8-10"
        />
        <path
          fill="#58bcee"
          stroke="#104466"
          strokeWidth="3.9"
          d="M53 29q11-10 45-9c12 0 16 3 19 16l21 78q2.2 9-11 11l-47 3Z"
        />
        <path fill="#237eaf" d="m101 33 31 84-37 4Z" />
        <path
          stroke="#105781"
          strokeWidth="2.1"
          d="m111 82 4-8m-4 20 7-14m-7 26 10-19m-9 30q6-10 11-23m-6 22 8-16m-2 15 5-9"
        />
        <path
          fill="#9cdcfa"
          stroke="#104466"
          strokeWidth="3.8"
          d="M11 118q6-53 18-88 2-8 12-8L105 20c9 0 10 7 9 14l-7 86q-1 11-12 11l-75-2q-10-.2-9-11Z"
        />
        <path
          fill="#fffdf8"
          stroke="#14517a"
          strokeWidth="3.1"
          d="M13 109q5-45 16-80 .9-7 12-7L106 20q8 .3 7 9l-10 76q-2 18-13 18l-67-2c-8-.3-11-3.1-10-12Z"
        />
        <path stroke="#82b8cd" strokeWidth="1.8" d="M17 114q50 7 76 3m-67 4 22 .7" />
        <path
          fill="#fff"
          stroke="#175070"
          strokeWidth="3.15"
          d="M14 103q6-45 15-74 1.8-7 12-7L106 20q9 0 7 10-7 40-9 66l-18 17q-28 1-64-1-9 0-8-9Z"
        />
        <path fill="#8ad6fb" d="M26.6 43q3.1-19 10.6-19.2L106 21.7c8-1 5 5.5 3.2 19.6Q70 41 26.6 43Z" />
        <path stroke="#175070" strokeWidth="2.7" d="M26 43.8q24-1.6 83.3-2" />
        <path
          stroke="#165479"
          strokeWidth="2.6"
          fill="#b4e8fb"
          d="M85.2 112.9q2.3-4.1 1.9-14.4 11 .4 16.9-2.7Z"
        />
        <g transform="translate(43 1)">
          <Binding />
        </g>
        <g transform="translate(69 -1)">
          <Binding />
        </g>
        <g transform="translate(95 -.7)">
          <Binding />
        </g>
        <path
          stroke="#55a9d8"
          strokeWidth="7.3"
          d="m39 60 5-.4m13.5.2 5-.1m14.1-.6 5-.2m13-.2h3M33.6 81l5-.1m12.9-.4 3.9.1M73 80l4.8-.2m16.1-.1h2.7M32 100.9h5m14.3-.2 4.7.2m13.8-.3 5-.1"
        />
        <path stroke="#f2557d" strokeWidth="4.3" d={dateLoop} />
        {date ? (
          <path
            key={date}
            pathLength="1"
            className="agenda-loop"
            d={dateLoop}
            stroke="#bc234c"
            strokeWidth="4.5"
          />
        ) : (
          <PenTrace d={dateLoop} color="#b82350" width={4.6} />
        )}
      </g>
    </svg>
  )
}

const ring = 'M37 4C23-3 2 7 2 25c0 14 12 23 25 23C42 48 52 36 49 20 47 8 37 2 26 3'

export function DayNumber({ day, today }: { day: number; today: boolean }) {
  return (
    <span className="date-number">
      {day}
      <span className="day-ink" aria-hidden="true" data-day={day} />
      <svg viewBox="0 0 52 50" fill="none" stroke="#eb6887" strokeLinecap="round" aria-hidden="true">
        {today && (
          <>
            <path strokeWidth="2.4" d={ring} />
            <path strokeWidth="1.25" d="M3 32C0 21 5 11 15 6m20 40c8-2 14-7 15-16" />
          </>
        )}
        <PenTrace d={ring} color={today ? '#bc2a54' : '#448fb3'} width={today ? 3.4 : 2.4} />
      </svg>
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
