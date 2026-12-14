import { describe, expect, it } from 'vitest'
import type { CalendarEventDTO } from '@balance/contracts'
import { buildAgenda } from './agenda'

const before = new Date(2028, 1, 28)
const leapDay = new Date(2028, 1, 29)
const after = new Date(2028, 2, 1)

function event(start: Date, end: Date): CalendarEventDTO {
  return {
    id: 'dinner',
    title: 'Ужин',
    description: null,
    allDay: false,
    color: 'rose',
    start: start.toISOString(),
    end: end.toISOString(),
    userId: 'user',
    userName: null,
    groupId: null,
    createdAt: start.toISOString(),
  }
}

describe('События и сроки по дням', () => {
  it('показывает каждый местный день до границы события, исключая полночь', () => {
    const overnight = event(new Date(2028, 1, 28, 23, 30), after)
    const rows = buildAgenda(before, after, [overnight])
    expect(rows.map((day) => day.key)).toEqual(['2028-02-28', '2028-02-29', '2028-03-01'])
    expect(rows.map((day) => day.events)).toEqual([[overnight], [overnight], []])
  })

  it('учитывает оба края видимого диапазона и сохраняет порядок событий', () => {
    const startsBefore = event(before, after)
    const within = event(leapDay, new Date(2028, 1, 29, 23, 59))
    const endedBefore = event(before, leapDay)
    const startsAfter = event(after, new Date(2028, 2, 2))
    const rows = buildAgenda(leapDay, leapDay, [startsBefore, endedBefore, within, startsAfter])
    expect(rows[0]?.events).toEqual([startsBefore, within])
  })

  it('сохраняет все сроки одного дня, не затрагивая задачи без срока', () => {
    const morning = { id: 'a', title: 'Утро', deadline: leapDay.toISOString() }
    const evening = { id: 'b', title: 'Вечер', deadline: new Date(2028, 1, 29, 23, 59).toISOString() }
    const tasks = [morning, evening, { id: 'c', title: 'Без срока', deadline: null }]
    expect(buildAgenda(before, after, [], tasks).map((day) => day.tasks)).toEqual([
      [],
      [morning, evening],
      [],
    ])
  })
})
