import { Fragment, useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import { PageBreak } from '@/shared/ui/paper-edge'
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { ru } from 'date-fns/locale'
import type { CalendarEventDTO } from '@balance/contracts'
import { EVENT_COLOR_CLASSES, useEvents } from '@/entities/event'
import { useTasks } from '@/entities/task'
import { fmtDate, fmtTime, WEEKDAY_SHORT } from '@/shared/lib/format'
import { usePenStroke } from '@/shared/ui/use-pen-stroke'
import { animateUnlessReduced, pageMotion } from '@/shared/lib/motion'
import { dialogTriggerProps } from '@/shared/lib/use-dialog-state'
import { Disclosure } from '@/shared/ui/disclosure'
import { MonthSwitcher } from '@/shared/ui/month-switcher'
import { BrushLabel, PaperSurface } from '@/shared/ui/paper-surface'
import { ChevronDown, Pencil, Plus, RefreshCw } from '@/shared/ui/pen-icons'
import { Skeleton } from '@/shared/ui/skeleton'
import { buildAgenda, type AgendaDay } from '../model/agenda'
import { AgendaRecords } from './agenda-records'
import { AgendaHeading, FreeDay } from './agenda-heading'
import { DayNumber, DayMarks } from './datebook'

const week = { weekStartsOn: 1 } as const
const lastEventTime = Date.UTC(9999, 11, 31, 23, 59, 59, 999)

function keyboardDate(event: KeyboardEvent, day: Date) {
  switch (event.key) {
    case 'ArrowLeft':
      return addDays(day, -1)
    case 'ArrowRight':
      return addDays(day, 1)
    case 'ArrowUp':
      return addDays(day, -7)
    case 'ArrowDown':
      return addDays(day, 7)
    case 'PageUp':
      return addMonths(day, -1)
    case 'PageDown':
      return addMonths(day, 1)
    case 'Home':
      return startOfWeek(day, week)
    case 'End':
      return endOfWeek(day, week)
  }
}

function timeRange(event: CalendarEventDTO, includeDate = false) {
  const multiple = !isSameDay(event.start, event.end)
  if (!multiple) {
    const time = event.allDay ? 'Весь день' : fmtTime(event.start) + '–' + fmtTime(event.end)
    return includeDate ? fmtDate(event.start) + ' · ' + time : time
  }
  const when = (iso: string) => fmtDate(iso) + (event.allDay ? '' : ', ' + fmtTime(iso))
  return when(event.start) + ' – ' + when(event.end)
}

function AgendaEvent({
  event,
  onOpen,
  monthly = false,
}: {
  event: CalendarEventDTO
  onOpen: () => void
  monthly?: boolean
}) {
  return (
    <button
      type="button"
      {...dialogTriggerProps}
      className={monthly ? 'month-event' : 'agenda-event'}
      data-color={event.color}
      data-range={monthly || !isSameDay(event.start, event.end) || undefined}
      onClick={onOpen}
    >
      <PaperSurface seed={event.id} />
      <i className="event-slash" style={{ backgroundColor: EVENT_COLOR_CLASSES[event.color].hex }} />
      <span className="event-name">
        <b>{event.title}</b>
        {!monthly && event.groupId && event.userName && <small>{event.userName}</small>}
      </span>
      <span className="event-schedule">{timeRange(event, monthly)}</span>
      <Pencil />
    </button>
  )
}

// Ink runs along the printed rules. The dates themselves are already readable
// and clickable, even if the next PageDown arrives before the brush lifts.
function ruleMonth(page: HTMLElement, reverse: boolean) {
  page.querySelectorAll('.week-rule i').forEach((rule, index) => {
    const ink = rule.getAnimations()[0]
    if (ink?.playState === 'running') return
    const front = (x: number) => {
      const px = (dx: number) => (reverse ? 100 - x - dx : x + dx) + '%'
      return `polygon(${px(-48)} 0%,${px(-3)} 0%,${px(0)} 55%,${px(-6)} 100%,${px(-62)} 100%,${px(-42)} 54%)`
    }
    animateUnlessReduced(
      rule,
      { clipPath: [front(0), front(164)], opacity: [0, 0.9, 0.72, 0] },
      {
        duration: 238,
        delay: index * 14,
        easing: 'cubic-bezier(.15,.43,.33,.96)',
      },
    )
  })
}

function WeekdayTitle({ label, chosen }: { label: string; chosen: boolean }) {
  const stroke = usePenStroke(chosen)

  return (
    <span>
      {label}
      <svg viewBox="0 0 62 12" fill="none" aria-hidden="true">
        <path {...stroke} stroke="currentColor" strokeWidth="3" strokeLinecap="round" d="M6 7Q28 3 55 5" />
      </svg>
    </span>
  )
}

function MonthGrid({
  anchor,
  records,
  onSelect,
}: {
  anchor: Date
  records: AgendaDay[]
  onSelect: (date: Date) => void
}) {
  const moveFocus = useRef(false)
  const page = useRef<HTMLElement>(null)
  const month = format(anchor, 'yyyy-MM')
  const lastMonth = useRef(month)
  useLayoutEffect(() => {
    if (lastMonth.current !== month) {
      ruleMonth(page.current!, month < lastMonth.current)
      lastMonth.current = month
    }
  }, [month])
  const selectedDay = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (moveFocus.current) selectedDay.current?.focus()
    moveFocus.current = false
  }, [anchor])

  return (
    <section ref={page} className="month-page" aria-label="Дни месяца">
      <MonthSwitcher
        month={month}
        onChange={(value) => onSelect(parseISO(value + '-01'))}
        onToday={() => onSelect(new Date())}
      />
      <div className="week-heading" aria-hidden="true">
        {WEEKDAY_SHORT.map((label, index) => (
          <WeekdayTitle key={label} label={label} chosen={index === (anchor.getDay() + 6) % 7} />
        ))}
      </div>
      <p className="sr-only" id="day-navigation">
        Стрелки выбирают день, Page Up и Page Down переключают месяцы.
      </p>
      <div
        className="month-dates"
        data-weeks={records.length / 7}
        role="group"
        aria-label="Выберите день"
        aria-describedby="day-navigation"
      >
        {records.map((row, i) => {
          const { date, events, tasks } = row
          const current = isSameDay(date, anchor)
          const outside = !isSameMonth(date, anchor)
          const today = isToday(date)
          return (
            <Fragment key={row.key}>
              <button
                type="button"
                data-date={row.key}
                data-outside={outside || undefined}
                ref={current ? selectedDay : undefined}
                tabIndex={current ? 0 : -1}
                aria-current={today ? 'date' : undefined}
                aria-pressed={current}
                aria-label={
                  format(date, 'EEEE, d MMMM yyyy', { locale: ru }) +
                  (events.length ? ', событий ' + events.length : '') +
                  (tasks.length ? ', задач ' + tasks.length : '')
                }
                disabled={date.getFullYear() < 1 || date.getFullYear() > 9999}
                onClick={() => {
                  onSelect(date)
                  // A neighbouring date can move from the last row to the first.
                  // Keep the month controls in reach without recentering a visible grid.
                  if (outside) {
                    page.current?.scrollIntoView({
                      block: 'nearest',
                      behavior: pageMotion.matches ? 'smooth' : 'instant',
                    })
                  }
                }}
                onKeyDown={(event) => {
                  if (event.altKey || event.metaKey || event.ctrlKey) return
                  const next = keyboardDate(event, date)
                  if (!next) return
                  event.preventDefault()
                  if (next.getFullYear() < 1 || next.getFullYear() > 9999) return
                  moveFocus.current = true
                  onSelect(next)
                }}
              >
                <DayNumber day={date.getDate()} today={today} />
                <DayMarks events={events} due={tasks.length > 0} />
              </button>
              {(i + 1) % 7 === 0 && i !== records.length - 1 && (
                <span className="week-rule" aria-hidden="true">
                  <i />
                </span>
              )}
            </Fragment>
          )
        })}
      </div>
      <div className="month-key">
        <span>
          <i />
          Событие
        </span>
        <span>
          <i className="due-mark" />
          Срок задачи
        </span>
      </div>
    </section>
  )
}

export function CalendarMonth({
  anchor,
  groupId,
  onSelect,
  onEventClick,
}: {
  anchor: Date
  groupId: string | null
  onSelect: (date: Date) => void
  onEventClick: (event: CalendarEventDTO | null) => void
}) {
  const monthStart = startOfMonth(anchor)
  const monthEnd = endOfMonth(anchor)
  const start = startOfWeek(monthStart, week)
  const end = endOfWeek(monthEnd, week)
  // December 9999 also displays disabled January cells beyond the API's four-digit year.
  const eventsQuery = useEvents(start, new Date(Math.min(end.getTime(), lastEventTime)), groupId)
  const tasksQuery = useTasks('todo', groupId)
  const events = eventsQuery.data ?? []
  const records = buildAgenda(start, end, events, tasksQuery.data)
  const selected = records.find((row) => isSameDay(row.date, anchor))!
  const monthEvents = events.filter(
    (e) => Date.parse(e.end) > monthStart.getTime() && Date.parse(e.start) <= monthEnd.getTime(),
  )
  const loading = eventsQuery.isLoading || tasksQuery.isLoading
  const error = eventsQuery.isError || tasksQuery.isError
  return (
    <div className="planner">
      <MonthGrid anchor={anchor} records={records} onSelect={onSelect} />
      <PageBreak page="calendar" />
      <section className="day-page" aria-label="Планы на день">
        <AgendaHeading day={selected} />
        <AgendaRecords key={groupId} className="agenda-records" loading={loading}>
          {loading && <Skeleton className="h-16" />}
          {error && (
            <div role="alert">
              Не удалось загрузить{' '}
              {eventsQuery.isError && tasksQuery.isError
                ? 'планы'
                : eventsQuery.isError
                  ? 'события'
                  : 'задачи'}
              .
              <button
                type="button"
                className="ink-link"
                onClick={() => {
                  if (eventsQuery.isError) void eventsQuery.refetch()
                  if (tasksQuery.isError) void tasksQuery.refetch()
                }}
              >
                <RefreshCw />
                <BrushLabel>Повторить загрузку</BrushLabel>
              </button>
            </div>
          )}
          {!error && !loading && !selected.events.length && !selected.tasks.length && <FreeDay />}
          {selected.events.map((event) => (
            <AgendaEvent key={event.id} event={event} onOpen={() => onEventClick(event)} />
          ))}
          {!!selected.tasks.length && (
            <h3>
              <span>Сроки задач</span>
            </h3>
          )}
          {selected.tasks.map((task) => (
            <div className="agenda-deadline" key={task.id}>
              <i className="due-mark" aria-hidden="true" />
              <b>{task.title}</b>
              <span>{fmtTime(task.deadline)}</span>
            </div>
          ))}
        </AgendaRecords>
        <button
          type="button"
          {...dialogTriggerProps}
          className="agenda-add"
          onClick={() => onEventClick(null)}
        >
          <svg className="agenda-pencil" aria-hidden="true" viewBox="0 0 310 50">
            <path
              fill="url(#add-hatch)"
              d="M5 31Q13 23 37 19L36 18Q71 5 107 7L103 6L177 5L169 7Q206 3 251 13L245 14L295 17L301 23Q299 34 251 32L258 35L215 39Q153 45 97 41L105 43Q60 41 13 32L15 34Z"
            />
          </svg>
          <Plus />
          <BrushLabel>Добавить событие</BrushLabel>
        </button>
        {!!monthEvents.length && (
          <Disclosure className="month-events">
            <summary>
              <BrushLabel>События месяца</BrushLabel> <span>{monthEvents.length}</span> <ChevronDown />
            </summary>
            <div>
              {monthEvents.map((event) => (
                <AgendaEvent monthly key={event.id} event={event} onOpen={() => onEventClick(event)} />
              ))}
            </div>
          </Disclosure>
        )}
      </section>
    </div>
  )
}
