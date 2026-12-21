import { randomUUID } from 'node:crypto'
import {
  BUDGET_CATEGORIES,
  isValidTimeZone,
  mailSuggestionSchema,
  type MailSuggestion,
} from '@balance/contracts'
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz'
import { z } from 'zod'

const localMinute = z.iso.datetime({ local: true, precision: -1 })
const zonedMinute = z.iso.datetime({ offset: true, precision: -1 })
const amountInRubles =
  /(?<![\d.,])(?:\d{1,3}(?: \d{3})+|\d+)(?:[,.]\d{1,2})?\s*(?:₽|руб(?:\.|лей|ля|ль)?|р\.|RUB)(?!\p{L})/giu
const settled = {
  expense:
    /оплачен[аоы]?|списан[аоы]?|кассовый чек|оплата (?:прошла|выполнена)|плат[её]ж (?:провед[её]н|выполнен|успешен|принят)|вы оплатили|paid\b/iu,
  income: /зачислен[аоы]?|поступлени[ея]|поступил[иоа]?|получен перевод|возврат выполнен|credited\b/iu,
}
const unconfirmed =
  /(?<!\p{L})не\s*(?:был[ао]?\s+)?(?:оплачен|списан|зачислен|прош[её]л|прошла|выполнен|провед[её]н)|отклон[её]н|отмен[её]н|ожида[ею]т|к оплате|предстоит|буд(?:ет|ут)|баланс|остаток|скидк|бонус|unpaid|declined/iu

function normalize(value: string) {
  return value.trim().replace(/\s+/g, ' ')
}

// Проверяем валюту и сумму по оригиналу, переводим рубли в копейки без арифметики модели.
function confirmedAmount(raw: unknown, type: unknown, quote: string, source: string) {
  if (typeof raw !== 'string' || (type !== 'expense' && type !== 'income')) return null
  const amount = normalize(raw)
  if (!settled[type].test(quote)) return null
  const index = source.indexOf(quote)
  const context = source.slice(Math.max(0, index - 16), index + quote.length)
  if (unconfirmed.test(context)) return null
  if (type === 'expense' && /возврат|возвращ|refund/iu.test(context)) return null
  const values = quote.match(amountInRubles) ?? []
  if (values.length !== 1 || values[0] !== amount) return null
  const [whole, fraction = ''] = amount
    .replace(/\s/g, '')
    .split(/[^\d,.]/, 1)[0]!
    .split(/[,.]/)
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}

const months = ['янв', 'фев', 'мар', 'апр', 'ма[йя]', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

// Сверяем локальную дату до преобразования в UTC. Для относительных дат опорой служит день письма.
function mentionsDate(quote: string, value: string, receivedLocal: string | null) {
  const day = value.slice(0, 10)
  const [year, month, date] = day.split('-').map(Number)
  if (quote.includes(day)) return true
  const explicit = new RegExp(
    '(?<!\\d)0?' +
      date +
      '(?:[./-]0?' +
      month +
      '(?!\\d)|\\s+' +
      months[month! - 1] +
      '\\p{L}*\\.?)' +
      '(?:[\\s./-]+(\\d{4})(?!\\d))?',
    'iu',
  ).exec(quote)
  if (explicit) return !explicit[1] || Number(explicit[1]) === year
  if (!receivedLocal) return false
  const difference = (Date.parse(day) - Date.parse(receivedLocal.slice(0, 10))) / 86_400_000
  if (difference === 0) return /сегодня|today/iu.test(quote)
  if (difference === 1) return /(?<!после)завтра|tomorrow/iu.test(quote)
  if (difference === 2) return /послезавтра/iu.test(quote)
  return difference === -1 && /вчера|yesterday/iu.test(quote)
}

function mentionsTime(quote: string, value: string) {
  if (value.length === 10) return true
  const hour = Number(value.slice(11, 13))
  const minute = value.slice(14, 16)
  const pattern = '(?<!\\d)0?' + hour + '[:.]' + minute + '(?!\\d)'
  return (
    new RegExp(pattern).test(quote) ||
    (minute === '00' && new RegExp('(?<!\\d)0?' + hour + '\\s*час').test(quote))
  )
}

function instant(value: unknown, timezone: string) {
  if (typeof value !== 'string') return value
  if (zonedMinute.safeParse(value).success) return new Date(value).toISOString()
  if (!localMinute.safeParse(value).success) return value
  const time = fromZonedTime(value, timezone)
  if (formatInTimeZone(time, timezone, "yyyy-MM-dd'T'HH:mm") !== value) return undefined
  return time.toISOString()
}

function validRange(start: string, end: string | null) {
  if (!end) return true
  const allDay = start.length === 10
  if (allDay !== (end.length === 10)) return false
  return allDay ? end >= start : Date.parse(end) > Date.parse(start)
}

function matchesInvitation(quote: string, field: 'DTSTART' | 'DTEND', value: string, timezone: string) {
  const match = new RegExp(
    '(?:^|\\s)' + field + '((?:;[^:\\s]+)?):(\\d{8})(?:T(\\d{6})(Z)?)?(?=\\s|$)',
    'i',
  ).exec(quote)
  if (!match) return false
  const [, params, date, time, utc] = match
  if (!time) {
    if (value.length !== 10) return false
    // В ICS граница целого дня исключающая, в форме «Баланса» обе даты включены.
    const boundary = Date.parse(value) + (field === 'DTEND' ? 86_400_000 : 0)
    return new Date(boundary).toISOString().slice(0, 10).replaceAll('-', '') === date
  }
  if (value.length === 10) return false
  const zone = utc ? 'UTC' : (/;TZID=([^;]+)/i.exec(params ?? '')?.[1] ?? timezone)
  return isValidTimeZone(zone) && formatInTimeZone(value, zone, 'yyyyMMddHHmmss') === date! + time
}

/** Ошибка в одном черновике не лишает пользователя сводки и остальных предложений. */
export function readSuggestions(
  raw: unknown,
  source: string,
  timezone: string,
  receivedLocal: string | null = null,
): MailSuggestion[] {
  if (!Array.isArray(raw)) return []
  const result: MailSuggestion[] = []
  for (const candidate of raw.slice(0, 3)) {
    if (!candidate || typeof candidate.quote !== 'string') continue
    const quote = normalize(candidate.quote)
    if (!quote || !source.includes(quote)) continue
    const parsed = mailSuggestionSchema.safeParse({
      ...candidate,
      quote,
      id: randomUUID(),
      due: instant(candidate.due, timezone),
      start: instant(candidate.start, timezone),
      end: instant(candidate.end, timezone),
      amount: confirmedAmount(candidate.amount, candidate.type, quote, source),
    })
    if (!parsed.success) continue
    const item = parsed.data
    if (result.some((other) => other.kind === item.kind)) continue
    const mentioned = (value: string) =>
      mentionsDate(quote, value, receivedLocal) && mentionsTime(quote, value)
    if (item.kind === 'event') {
      if (!validRange(item.start, item.end) || /(?:METHOD:CANCEL|STATUS:CANCELLED)\b/i.test(source)) continue
      if (!mentioned(candidate.start) && !matchesInvitation(quote, 'DTSTART', item.start, timezone)) continue
      if (item.end && !mentioned(candidate.end) && !matchesInvitation(quote, 'DTEND', item.end, timezone)) {
        item.end = null
      }
    }
    if (item.kind === 'task' && item.due && !mentioned(candidate.due)) item.due = null
    if (item.kind === 'transaction') {
      if (item.date && !mentionsDate(quote, item.date, receivedLocal)) item.date = null
      const categories: readonly string[] = BUDGET_CATEGORIES[item.type]
      if (!categories.includes(item.category)) item.category = categories.at(-1)!
    }
    result.push(item)
  }
  return result
}
