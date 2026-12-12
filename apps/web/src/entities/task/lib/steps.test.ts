import { expect, it } from 'vitest'
import { stepLabel, clock, duration, planSteps, remainingSeconds } from './steps'

const base = { id: 'a', title: 'Тест', done: false, minutes: 25, startedAt: null, elapsedMs: 0 }

it('считает от фактического времени, в том числе после сна вкладки', () => {
  const step = { ...base, startedAt: new Date(100).toISOString(), elapsedMs: 40000 }
  expect(clock(0)).toBe('00:00')
  expect(clock(remainingSeconds(step, 60100))).toBe('23:20')
  expect(remainingSeconds(step, 3e6)).toBe(0)
  expect(remainingSeconds({ ...step, startedAt: null }, 3e6)).toBe(1460)
  expect(duration(60)).toBe('1 ч')
  expect(duration(119)).toBe('1 ч 59 мин')
})
it('держит в фокусе текущий шаг и не меняет исходный порядок', () => {
  const list = [
    base,
    { ...base, id: 'b', done: true },
    { ...base, id: 'c', startedAt: '2026-01-02T03:04:05Z' },
    { ...base, id: 'd' },
  ]
  expect(planSteps(list).preview.map((s) => s.id)).toEqual(['b', 'c', 'a'])
  expect(list[0]).toBe(base)
  expect(planSteps([]).preview).toEqual([])
})

it('отличает время, которое вышло, от выполненного шага', () => {
  const spent = { ...base, elapsedMs: base.minutes * 60000 }
  const plan = planSteps([spent])
  expect(stepLabel(spent, plan)).toBe('Время вышло')
  expect(stepLabel({ ...base, startedAt: new Date(100).toISOString() }, plan, true)).toBe('Время вышло')
  expect(stepLabel({ ...spent, done: true }, plan, true)).toBe('Готово')
})
