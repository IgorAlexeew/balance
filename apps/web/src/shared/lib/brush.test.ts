import { expect, it } from 'vitest'
import { brushDashes, brushFrame } from './brush'

it('стирает от левого края и сохраняет контур при повторном входе', () => {
  const partial = brushFrame([], true, 0.2)
  expect(partial[0]?.[1]).toBeCloseTo(0.488)
  expect(brushFrame(partial, false, 0)).toEqual(partial)
  const wiped = brushFrame(partial, false, 0.3)
  expect(wiped[0]?.[0]).toBeGreaterThan(0)
  expect(wiped[0]?.[1]).toEqual(partial[0]?.[1])
  expect(brushFrame(wiped, true, 0)).toEqual(wiped)
  const fragments = brushFrame(wiped, true, 0.04)
  expect(fragments.length).toBe(2)
  expect(brushFrame(fragments, true, 1)).toEqual([[0, 1]])
  expect(brushFrame(fragments, false, 1)).toEqual([])
})

it('не создаёт перекрытий после серии коротких наведений', () => {
  let parts = brushFrame([], true, 0.5)
  for (let i = 0; i < 60; i++) {
    const before = parts
    parts = brushFrame(parts, i % 2 === 1, ((i % 7) + 1) / 50)
    expect(brushFrame(before, i % 2 === 1, 0)).toEqual(before)
    for (const [index, [a, b]] of parts.entries()) {
      expect(a).toBeGreaterThan(parts[index - 1]?.[1] ?? -1)
      expect(b).toBeGreaterThan(a)
      expect(b).toBeLessThanOrEqual(1)
    }
  }
})

it('не смыкает пробелы между двумя касаниями при обводке аватара', () => {
  expect(brushDashes([])).toBe('1 3')
  expect(brushDashes([[0, 1]])).toBe('1 1 1 3')
  expect(brushDashes([[0.5, 1]])).toBe('1 1.5 0.5 3')
  expect(
    brushDashes([
      [0, 0.25],
      [0.5, 1],
    ]),
  ).toBe('1 1 0.25 0.25 0.5 3')
})

it('рисует линии по очереди и не теряет фрагменты при обратном движении', () => {
  expect(brushDashes([[0, 0.25]], 0, 2)).toBe('1 1 0.5 3')
  expect(brushDashes([[0, 0.5]], 1, 2)).toBe('1 3')
  expect(brushDashes([[0.5, 1]], 0, 2)).toBe('1 3')
  expect(
    brushDashes(
      [
        [0, 0.125],
        [0.25, 0.75],
      ],
      0,
      2,
    ),
  ).toBe('1 1 0.25 0.25 0.5 3')
  expect(
    brushDashes(
      [
        [0, 0.125],
        [0.25, 0.75],
      ],
      1,
      2,
    ),
  ).toBe('1 1 0.5 3')
})
