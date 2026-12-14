import { expect, it } from 'vitest'
import { taskCreateSchema } from '@balance/contracts'
import { taskFormDefaults, taskFormSchema, toTaskInput } from './task-form'

it('отправляет шаги при создании и не затирает их при правке названия', () => {
  const values = { ...taskFormDefaults(null), title: 'Порядок', steps: [{ title: '  Полка ', minutes: 90 }] }
  const parsed = taskFormSchema.parse(values)
  expect(taskCreateSchema.parse(toTaskInput(parsed, null)).steps).toEqual([{ title: 'Полка', minutes: 90 }])
  expect(toTaskInput({ ...parsed, steps: [] }, null)).not.toHaveProperty('steps')
})
it('показывает ошибку до отправки неверной длительности или пустого шага', () => {
  const values = { ...taskFormDefaults(null), title: 'Порядок' }
  for (const [title, minutes] of [
    [' ', 10],
    ['Шаг', 120],
    ['Шаг', 1.5],
    ['Шаг', 0],
  ]) {
    expect(taskFormSchema.safeParse({ ...values, steps: [{ title, minutes }] }).success).toBe(false)
  }
})
