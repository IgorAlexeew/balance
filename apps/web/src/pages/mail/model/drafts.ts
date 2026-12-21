import type { MailSuggestion } from '@balance/contracts'
import { addHours, parseISO } from 'date-fns'
import { fmtDate, fmtDateTime, formatMoney, isoToLocalInput, kopecksToInput } from '@/shared/lib/format'

export function taskFields(s: Extract<MailSuggestion, { kind: 'task' }>) {
  const deadline = !s.due ? '' : s.due.length === 10 ? s.due + 'T23:59' : isoToLocalInput(s.due)
  return { title: s.title, deadline }
}

export function eventFields(s: Extract<MailSuggestion, { kind: 'event' }>) {
  const allDay = s.start.length === 10
  const start = allDay ? s.start + 'T00:00' : isoToLocalInput(s.start)
  const end = allDay
    ? (s.end ?? s.start) + 'T23:59'
    : isoToLocalInput(s.end ?? addHours(parseISO(s.start), 1).toISOString())
  return { title: s.title, allDay, start, end }
}

export function transactionFields(s: Extract<MailSuggestion, { kind: 'transaction' }>) {
  return {
    type: s.type,
    amount: kopecksToInput(s.amount),
    category: s.category,
    date: s.date ?? '',
    description: s.title,
  }
}

export function suggestionDetails(s: MailSuggestion) {
  switch (s.kind) {
    case 'task':
      if (!s.due) return 'Без срока'
      return s.due.length === 10 ? 'До конца дня, ' + fmtDate(s.due) : 'Срок — ' + fmtDateTime(s.due)
    case 'event':
      if (s.start.length === 10)
        return fmtDate(s.start) + (s.end && s.end !== s.start ? ' – ' + fmtDate(s.end) : ' · весь день')
      return fmtDateTime(s.start) + (s.end ? ' – ' + fmtDateTime(s.end) : ' · длительность в форме — 1 час')
    case 'transaction':
      return [formatMoney(s.amount), s.category, s.date ? fmtDate(s.date) : 'Уточните дату'].join(' · ')
  }
}
