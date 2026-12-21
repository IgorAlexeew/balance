import { describe, expect, it } from 'vitest'
import { readSuggestions } from '../src/modules/mail/mail-suggestions'

const timezone = 'Europe/Saratov'
const receipt = {
  kind: 'transaction',
  type: 'expense',
  title: 'Покупка',
  category: 'Продукты',
  amount: '1 234,50 ₽',
  date: null,
  quote: 'Оплачено 1 234,50 ₽.',
}

describe('Извлечение черновиков', () => {
  it('проверяет рубли и копейки по цитате и пропускает одно предложение на каждый вид действия', () => {
    const raw = { ...receipt, amount: '1\u00a0234,50 ₽', id: 'foreign', groupId: 'foreign' }
    const items = readSuggestions([raw, raw], receipt.quote, timezone)
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ type: 'expense', amount: 123450 })
    expect(items[0]).not.toHaveProperty('groupId')
    expect(items[0]!.id).not.toBe(raw.id)
  })
  it('распознаёт зачисления и использует общую категорию при неизвестной подсказке', () => {
    const quote = 'Зачислено 1250.4 RUB'
    const result = readSuggestions(
      [{ ...receipt, type: 'income', amount: '1250.4 RUB', quote }],
      quote,
      timezone,
    )
    expect(result).toMatchObject([{ type: 'income', amount: 125040, category: 'Прочие доходы' }])
  })
  it.each([
    ['Счёт к оплате 1 234,50 ₽.', '1 234,50 ₽'],
    ['Неоплаченный заказ 1 234,50 ₽.', '1 234,50 ₽'],
    ['Не оплачено 1 234,50 ₽.', '1 234,50 ₽'],
    ['Оплачено 1 234,50 ₽.', '234,50 ₽'],
    ['Оплачено 1 234,50 ₽.', '1 200,50 ₽'],
    ['Оплачено 5 евро.', '5 евро'],
    ['Будет списано 100 руб.', '100 руб.'],
    ['Кассовый чек возврата 17 ₽.', '17 ₽'],
    ['Зачислено 100 ₽.', '100 ₽'],
    ['Оплачено 10 ₽. Остаток 800 ₽.', '800 ₽'],
    ['Списано 10 ₽. Бонус 3 ₽.', '3 ₽'],
    ['Оплачено 1 000 ₽, комиссия 10 ₽.', '10 ₽'],
  ])('не выдаёт сомнительное списание по строке «%s»', (quote, amount) => {
    expect(readSuggestions([{ ...receipt, amount, quote }], quote, timezone)).toEqual([])
  })
  it('не позволяет вырезать отрицание из подтверждения', () => {
    const quote = 'оплачено 200 ₽'
    expect(readSuggestions([{ ...receipt, quote, amount: '200 ₽' }], 'Ещё не ' + quote, timezone)).toEqual([])
  })
  it('учитывает зону письма, отклоняет несуществующие даты и время окончания до начала', () => {
    const quote = 'Консультация 25 января в 18:00 по Москве.'
    const event = { kind: 'event', title: 'Консультация', quote, start: '2027-01-25T18:00+03:00', end: null }
    expect(readSuggestions([event], quote, timezone)).toMatchObject([
      { ...event, start: '2027-01-25T15:00:00.000Z' },
    ])
    expect(readSuggestions([{ ...event, end: '2027-01-25T13:00' }], quote, timezone)).toEqual([])
    expect(readSuggestions([{ ...event, start: '2027-02-29' }], quote, timezone)).toEqual([])
    expect(readSuggestions([{ ...event, start: '2027-01-25T09:00' }], quote, timezone)).toEqual([])
    expect(readSuggestions([{ ...event, start: '2027-02-21T18:00' }], quote, timezone)).toEqual([])
  })
  it('сверяет начало и конец с календарным приглашением, не предлагает отменённые встречи', () => {
    const quote = 'DTSTART:20261222T120000Z DTEND:20261222T134500Z'
    const event = {
      kind: 'event',
      title: 'Встреча',
      quote,
      start: '2026-12-22T12:00Z',
      end: '2026-12-22T13:45Z',
    }
    expect(readSuggestions([event], quote, timezone)).toMatchObject([
      { start: '2026-12-22T12:00:00.000Z', end: '2026-12-22T13:45:00.000Z' },
    ])
    expect(readSuggestions([event], 'METHOD:CANCEL ' + quote, timezone)).toEqual([])
    expect(readSuggestions([{ ...event, start: '2026-12-22T12:00' }], quote, timezone)).toEqual([])
    const local = { ...event, quote: 'DTSTART;TZID=Europe/Moscow:20261222T150000', end: null }
    expect(readSuggestions([local], local.quote, timezone)).toMatchObject([
      { start: '2026-12-22T12:00:00.000Z' },
    ])
    const days = {
      ...event,
      quote: 'DTSTART;VALUE=DATE:20261222 DTEND;VALUE=DATE:20261225',
      start: '2026-12-22',
      end: '2026-12-24',
    }
    expect(readSuggestions([days], days.quote, timezone)).toMatchObject([days])
  })
  it('проверяет относительную дату от дня письма через границу года, игнорирует выдуманный срок', () => {
    const quote = 'Завтра в 10:30 заберите заказ'
    const task = { kind: 'task', title: 'Получить заказ', due: '2027-01-01T10:30', quote }
    const received = '2026-12-31T23:59+04:00'
    expect(readSuggestions([task], quote, timezone, received)).toMatchObject([
      { due: '2027-01-01T06:30:00.000Z' },
    ])
    expect(readSuggestions([{ ...task, due: '2027-01-02T10:30' }], quote, timezone, received)).toMatchObject([
      { due: null },
    ])
    expect(readSuggestions([task], quote, timezone)).toMatchObject([{ due: null }])
  })
})
