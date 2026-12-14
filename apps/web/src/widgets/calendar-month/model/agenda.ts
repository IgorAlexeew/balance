import { eachDayOfInterval, endOfDay, format, startOfDay } from 'date-fns'
import type { CalendarEventDTO, TaskDTO } from '@balance/contracts'

type DueTask = Pick<TaskDTO, 'id' | 'title' | 'deadline'>

export interface AgendaDay {
  date: Date
  key: string
  until: number
  tasks: DueTask[]
  events: CalendarEventDTO[]
}

/** Дневник и календарь используют одни и те же границы местных дней.
 * Событие до полуночи не ставит отметку на следующем дне. */
export function buildAgenda(start: Date, end: Date, events: CalendarEventDTO[] = [], tasks: DueTask[] = []) {
  const days = eachDayOfInterval({ start, end }).map<AgendaDay>((date) => ({
    date,
    key: format(date, 'yyyy-MM-dd'),
    until: endOfDay(date).getTime(),
    events: [],
    tasks: [],
  }))
  for (const event of events) {
    const from = Date.parse(event.start)
    const to = Date.parse(event.end)
    for (const day of days) {
      if (to <= day.date.getTime()) break
      if (from <= day.until) day.events.push(event)
    }
  }
  if (tasks.length) {
    const byDate = new Map(days.map((day) => [day.date.getTime(), day]))
    for (const task of tasks) {
      if (task.deadline) byDate.get(startOfDay(task.deadline).getTime())?.tasks.push(task)
    }
  }
  return days
}
