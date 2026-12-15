import { describe, expect, it } from 'vitest'
import { findTasks } from './search'

const list = [
  { id: 'a', title: 'Переезд', steps: [{ title: 'Проверить счётчики' }, { title: 'Пересчитать счёт' }] },
  { id: 'b', title: 'Написать отчёт', steps: [{ title: 'Заполнить отчёт' }] },
  { id: 'c', title: 'Встреча', steps: [] },
]
describe('Поиск в текущем списке', () => {
  it('пропускает пустую строку без перестроения списка', () => {
    expect(findTasks(list, '  ').tasks).toBe(list)
  })
  it('показывает первое совпадение в шагах, сохраняя написание, порядок и уникальность', () => {
    const result = findTasks(list, ' ЧЕт ')
    expect(result.tasks).toEqual(list.slice(0, 2))
    expect(result.matchingSteps).toEqual(new Map([['a', 'Проверить счётчики']]))
  })
  it('обрабатывает пунктуацию буквально', () => {
    expect(findTasks(list, '.*').tasks).toEqual([])
  })
})
