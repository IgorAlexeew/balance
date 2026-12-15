import { expect, it } from 'vitest'
import { couple, covers, coverStyles, findCover, findCoverStyle } from './cover'

it('открывает рисунок пары, если выбор отсутствует или больше не поддерживается', () => {
  for (const id of [null, '', 'family-12', 'family-0', '../other']) {
    expect(findCover(id)).toBe(couple)
  }
})

it('выбирает стиль отдельно от сохранённого состава семьи', () => {
  expect(coverStyles.map((style) => style.id)).toEqual(['book', 'scarf'])
  for (const id of [null, '', 'family-3', '../scarf']) expect(findCoverStyle(id).id).toBe('book')
  for (const style of coverStyles) expect(findCoverStyle(style.id)).toBe(style)
})

it('связывает каждый рисунок с одним названием в профиле', () => {
  expect(covers.slice(0, 3).map((cover) => cover.id)).toEqual(['boy', 'girl', 'couple'])
  const children = covers.slice(3).map((cover) => cover.children)
  expect(children).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  for (const item of covers) expect(findCover(item.id)).toBe(item)
  expect(findCover('family-1').label).toBe('Семья · 1 ребёнок')
  expect(findCover('family-4').label).toBe('Семья · 4 ребёнка')
  expect(findCover('family-11').label).toBe('Семья · 11 детей')
})
