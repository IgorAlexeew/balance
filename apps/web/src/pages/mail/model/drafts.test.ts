import { describe, expect, it } from 'vitest'
import { eventFields, suggestionDetails, taskFields, transactionFields } from './drafts'

const title = 'Проверить запись'
const common = { title, id: 'test', quote: 'Проверьте запись' }

describe('Формы из писем', () => {
  it('оставляет задачу без срока, для даты без времени показывает конец дня', () => {
    const task = { ...common, kind: 'task', due: null } as const
    expect(taskFields(task)).toEqual({ title, deadline: '' })
    expect(taskFields({ ...task, due: '2026-12-21' }).deadline).toBe('2026-12-21T23:59')
  })
  it('использует местное время для события и явно показывает предложенный час при неизвестном окончании', () => {
    const event = {
      ...common,
      kind: 'event',
      start: new Date(2026, 11, 31, 23, 45).toISOString(),
      end: null,
    } as const
    expect(eventFields(event)).toEqual({
      title,
      allDay: false,
      start: '2026-12-31T23:45',
      end: '2027-01-01T00:45',
    })
    expect(suggestionDetails(event)).toContain('1 час')
    const withEnd = { ...event, end: new Date(2027, 0, 1, 2, 0).toISOString() }
    expect(eventFields(withEnd).end).toBe('2027-01-01T02:00')
    expect(suggestionDetails(withEnd)).not.toContain('1 час')
  })
  it('сохраняет интервалы на весь день', () => {
    expect(eventFields({ ...common, kind: 'event', start: '2026-12-31', end: '2027-01-02' })).toEqual({
      title,
      allDay: true,
      start: '2026-12-31T00:00',
      end: '2027-01-02T23:59',
    })
  })
  it('не подставляет сегодняшнюю дату при неизвестной дате операции, сохраняет копейки', () => {
    const tx = {
      ...common,
      kind: 'transaction',
      type: 'income',
      amount: 12505,
      category: 'Зарплата',
      date: null,
    } as const
    expect(transactionFields(tx)).toEqual({
      type: 'income',
      amount: '125.05',
      category: 'Зарплата',
      description: title,
      date: '',
    })
    expect(suggestionDetails(tx)).toContain('Уточните дату')
  })
})
