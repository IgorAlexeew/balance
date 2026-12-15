import { expect, it } from 'vitest'
import { formatClock, readClock, stepDigits } from './clock-value'

it('сохраняет локальное время с точностью до минуты, включая полночь', () => {
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m++) {
      const expected = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0')
      expect(formatClock({ hours: String(h), minutes: String(m) })).toBe(expected)
      expect(formatClock(readClock(expected)!)).toBe(expected)
    }
  }
})

it('принимает короткую запись с клавиатуры и вставку из буфера', () => {
  for (const text of ['9:05', '09.05', '905', ' 0905 ', '9 05']) {
    expect(formatClock(readClock(text)!)).toBe('09:05')
  }
})

it('не отправляет пустой сегмент или невозможное время', () => {
  for (const text of ['', '00', '7:3', '12:34:56', 'a:00', '34567']) expect(readClock(text)).toBeNull()
  for (const text of ['24:00', '23:60', '99:99']) expect(formatClock(readClock(text)!)).toBeNull()
  expect(formatClock({ hours: '', minutes: '00' })).toBeNull()
  expect(formatClock({ hours: '0', minutes: '' })).toBeNull()
})

it('прокручивает каждую колонку независимо в обе стороны', () => {
  expect(stepDigits('23', 1, 24)).toBe('00')
  expect(stepDigits('0', -1, 24)).toBe('23')
  expect(stepDigits('59', 1, 60)).toBe('00')
  expect(stepDigits('00', -1, 60)).toBe('59')
  expect(stepDigits('58', 5, 60)).toBe('03')
})
