import { useState } from 'react'
import { addDays, endOfDay, isSameDay, format, startOfDay, startOfWeek } from 'date-fns'
import { ru } from 'date-fns/locale'
import { Link } from 'react-router'
import { EVENT_COLOR_CLASSES, useEvents } from '@/entities/event'
import { buildAgenda, Datebook, DayNumber, DayMarks } from '@/widgets/calendar-month'
import { routes } from '@/shared/config'
import { fmtTime, relativeDay, WEEKDAY_SHORT } from '@/shared/lib/format'
import { BrushLabel } from '@/shared/ui/paper-surface'
import { ArrowRight } from '@/shared/ui/pen-icons'
import { Skeleton } from '@/shared/ui/skeleton'

function calendarLink(day: Date) {
  return routes.calendar + '?day=' + format(day, 'yyyy-MM-dd')
}

export function Diary({ groupId }: { groupId: string | null }) {
  const [selected, selectDay] = useState<Date | null>(null)
  const now = new Date()
  const day = selected ?? now
  const monday = startOfWeek(now, { weekStartsOn: 1 })
  const events = useEvents(monday, endOfDay(addDays(now, 13)), groupId)
  const entries = events.data ?? []
  const days = buildAgenda(monday, addDays(monday, 6), entries)
  const todayStart = startOfDay(now).getTime()
  const list = selected
    ? (days.find((row) => isSameDay(row.date, selected))?.events ?? [])
    : entries.filter((e) => Date.parse(e.end) > todayStart).slice(0, 3)
  return (
    <section className="paper diary" aria-label="Неделя">
      <Link
        to={calendarLink(day)}
        className="diary-heading"
        aria-label={'Открыть календарь, ' + format(day, 'd MMMM', { locale: ru })}
      >
        <h2>
          {format(day, 'd MMMM', { locale: ru })} <ArrowRight />
        </h2>
        <Datebook />
      </Link>
      <div className="week">
        {days.map(({ date, events: items, key }, i) => {
          const today = isSameDay(now, date)
          return (
            <button
              type="button"
              key={key}
              onClick={() => selectDay(selected && isSameDay(selected, date) ? null : date)}
              aria-pressed={!!selected && isSameDay(selected, date)}
              aria-current={today ? 'date' : undefined}
            >
              <span>{WEEKDAY_SHORT[i]}</span>
              <DayNumber day={date.getDate()} today={today} />
              <span className="sr-only">
                {format(date, 'MMMM', { locale: ru })}
                {items.length ? ', событий ' + items.length : ''}
              </span>
              <DayMarks events={items} />
            </button>
          )
        })}
      </div>
      <div className="diary-label">
        <h3 aria-live="polite">{selected ? 'События дня' : 'Ближайшие события'}</h3>
        {selected && (
          <button type="button" onClick={() => selectDay(null)}>
            <BrushLabel>Ближайшие</BrushLabel>
          </button>
        )}
      </div>
      {events.isLoading ? (
        <Skeleton className="h-14" />
      ) : events.isError ? (
        <div role="alert">
          Не удалось загрузить события.{' '}
          <button type="button" className="ink-link" onClick={() => void events.refetch()}>
            <BrushLabel>Повторить загрузку</BrushLabel>
          </button>
        </div>
      ) : list.length ? (
        list.map((e) => (
          <Link
            className="diary-event"
            to={calendarLink(selected ?? (Date.parse(e.start) < todayStart ? now : new Date(e.start)))}
            key={e.id}
          >
            <i className="event-slash" style={{ backgroundColor: EVENT_COLOR_CLASSES[e.color].hex }} />
            <span>
              <b>{e.title}</b>
              <small>
                {relativeDay(e.start)}
                {!isSameDay(e.start, e.end) && ' – ' + relativeDay(e.end)}
                {groupId && e.userName ? ' · ' + e.userName : ''}
              </small>
            </span>
            <span>{e.allDay ? 'Весь день' : fmtTime(e.start)}</span>
          </Link>
        ))
      ) : (
        <p className="quiet">{selected ? 'На этот день событий нет' : 'Событий пока нет'}</p>
      )}
    </section>
  )
}
