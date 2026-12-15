/** Local wall-clock time, independent of the date and time zone of its form. */
export type ClockValue = { hours: string; minutes: string }

export function readClock(text: string): ClockValue | null {
  const parts = /^(\d{1,2})[:. ]?(\d{2})$/.exec(text.trim())
  if (!parts) return null
  return { hours: parts[1]!, minutes: parts[2]! }
}

export function validDigits(value: string, limit: number) {
  return /^\d{1,2}$/.test(value) && Number(value) < limit
}

export function formatClock({ hours, minutes }: ClockValue) {
  if (!validDigits(hours, 24) || !validDigits(minutes, 60)) return null
  return hours.padStart(2, '0') + ':' + minutes.padStart(2, '0')
}

/** Adjust one column without carrying into the other column or changing the date. */
export function stepDigits(value: string, step: number, limit: number) {
  const from = validDigits(value, limit) ? Number(value) : 0
  return String((from + step + limit) % limit).padStart(2, '0')
}
