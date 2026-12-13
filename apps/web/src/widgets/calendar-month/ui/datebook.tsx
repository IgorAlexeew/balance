import type { CalendarEventDTO } from '@balance/contracts'
import { EVENT_COLOR_CLASSES } from '@/entities/event'

/** Настольный календарь с глянцевыми кольцами и обведённым днём. */
export function Datebook() {
  return <img className="datebook" src="/notebook/calendar.webp" width="544" height="544" alt="" />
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
