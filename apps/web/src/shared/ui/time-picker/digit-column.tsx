import type { RefObject } from 'react'
import { readClock, stepDigits, validDigits, type ClockValue } from './clock-value'
import { Button } from '../button'
import { ChevronDown, ChevronUpIcon } from '../pen-icons'
import { WritingRule } from '../writing-rule'

interface DigitColumnProps {
  part: keyof ClockValue
  value: ClockValue
  onChange: (time: ClockValue) => void
  onAccept: () => void
  input: RefObject<HTMLInputElement | null>
  other: RefObject<HTMLInputElement | null>
  errorId: string
}

export function DigitColumn({ part, value, onChange, onAccept, input, other, errorId }: DigitColumnProps) {
  const hour = part === 'hours'
  const limit = hour ? 24 : 60
  const digits = value[part]
  const valid = validDigits(digits, limit)
  const update = (text: string) => onChange({ ...value, [part]: text })
  function step(delta: number) {
    update(stepDigits(digits, delta, limit))
  }
  function next() {
    other.current?.focus({ preventScroll: true })
    other.current?.select()
  }
  return (
    <div className="clock-column">
      <Button
        type="button"
        size="icon"
        variant="ghost"
        tabIndex={-1}
        aria-label={hour ? 'На час больше' : 'На минуту больше'}
        onClick={() => step(1)}
      >
        <ChevronUpIcon />
      </Button>
      <span className="pen-field">
        <WritingRule />
        <input
          ref={input}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={2}
          role="spinbutton"
          aria-label={hour ? 'Часы' : 'Минуты'}
          aria-valuemin={0}
          aria-valuemax={limit - 1}
          aria-valuenow={valid ? Number(digits) : undefined}
          aria-invalid={!valid || undefined}
          aria-describedby={valid ? undefined : errorId}
          value={digits}
          onFocus={(e) => {
            if (digits.length === 2) e.currentTarget.select()
          }}
          onClick={(e) => e.currentTarget.select()}
          onPaste={(e) => {
            const time = readClock(e.clipboardData.getData('text'))
            if (time) {
              e.preventDefault()
              onChange(time)
            }
          }}
          onChange={(e) => {
            const text = e.target.value
            if (!/^\d{0,2}$/.test(text)) return
            const advance = hour && validDigits(text, limit) && (text.length === 2 || Number(text) > 2)
            update(advance ? text.padStart(2, '0') : text)
            if (advance) next()
          }}
          onKeyDown={(e) => {
            // A spin key can leave the caret behind both digits. Typing
            // immediately afterwards should still replace the whole value.
            if (/^\d$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
              const field = e.currentTarget
              if (digits.length === 2 && field.selectionStart === field.selectionEnd) field.select()
              return
            }
            if (e.key === 'Enter') onAccept()
            else if (e.key === 'ArrowUp') step(1)
            else if (e.key === 'ArrowDown') step(-1)
            else if (e.key === 'PageUp') step(hour ? 1 : 5)
            else if (e.key === 'PageDown') step(hour ? -1 : -5)
            else if (e.key === 'Home') update('00')
            else if (e.key === 'End') update(String(limit - 1))
            else if (hour ? ['ArrowRight', ':', '.'].includes(e.key) : e.key === 'ArrowLeft') next()
            else return
            e.preventDefault()
          }}
        />
      </span>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        tabIndex={-1}
        aria-label={hour ? 'На час меньше' : 'На минуту меньше'}
        onClick={() => step(-1)}
      >
        <ChevronDown />
      </Button>
    </div>
  )
}
