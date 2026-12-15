import { useId, useRef, useState, type Ref } from 'react'
import { formatClock, readClock, validDigits, type ClockValue } from './clock-value'
import { Button } from '../button'
import { DigitColumn } from './digit-column'
import { ClockFace } from './clock-face'
import { Check, Clock } from '../pen-icons'
import { PenTrace } from '../pen-trace'
import { Popover, PopoverContent, PopoverTrigger } from '../popover'
import { WritingRule } from '../writing-rule'

interface TimePickerProps {
  id?: string
  ref?: Ref<HTMLButtonElement>
  value: string
  onChange: (time: string) => void
  onBlur?: () => void
  disabled?: boolean
  inert?: boolean
  'aria-label'?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

/** Edit a local HH:mm. The form only receives a complete time when the paper closes. */
export function TimePicker({
  value,
  onChange,
  inert,
  'aria-label': label = 'Время',
  ...props
}: TimePickerProps) {
  const errorId = useId()
  const hours = useRef<HTMLInputElement>(null)
  const minutes = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<ClockValue | null>(null)
  const initial = readClock(value) ?? { hours: '00', minutes: '00' }
  const time = draft && formatClock(draft)
  function accept() {
    if (!draft) return
    if (!time) {
      const field = validDigits(draft.hours, 24) ? minutes : hours
      field.current?.focus()
      field.current?.select()
      return
    }
    if (time !== value) onChange(time)
    setDraft(null)
  }

  return (
    <span className="pen-field" data-kind="time" inert={inert}>
      <WritingRule />
      <Popover
        modal
        open={!!draft}
        onOpenChange={(open) => {
          if (open) setDraft(initial)
          else if (time) accept()
          else setDraft(null)
        }}
      >
        <PopoverTrigger asChild>
          <button
            {...props}
            type="button"
            className="clock-trigger"
            aria-label={value ? label + ' ' + value : label}
            onKeyDown={(event) => {
              if (event.ctrlKey || event.metaKey || event.altKey || !/^\d$/.test(event.key)) return
              event.preventDefault()
              setDraft({ ...initial, hours: event.key })
            }}
          >
            <span>{value || '––:––'}</span>
            <Clock>
              <PenTrace d="M12 5.4 12 12 16 14.3" color="#cc355c" />
            </Clock>
          </button>
        </PopoverTrigger>
        {draft && (
          <PopoverContent
            className="clock-picker"
            aria-label={label}
            sideOffset={7}
            onOpenAutoFocus={(event) => {
              event.preventDefault()
              // Opening by touch must not summon the keyboard over the minute keys.
              if (draft.hours.length === 2 && matchMedia('(pointer: coarse)').matches)
                (event.currentTarget as HTMLElement).focus({ preventScroll: true })
              else if (draft.hours.length === 1 && Number(draft.hours) > 2)
                minutes.current?.focus({ preventScroll: true })
              else hours.current?.focus({ preventScroll: true })
            }}
            onEscapeKeyDown={(event) => {
              event.preventDefault()
              setDraft(null)
            }}
          >
            <div className="clock-controls">
              <div className="clock-row">
                <div className="clock-note">
                  <ClockFace {...(time ? draft : initial)} />
                  <p className="clock-error" role="alert" id={errorId}>
                    {!time &&
                      (!validDigits(draft.hours, 24)
                        ? 'Укажите часы от 0 до 23'
                        : 'Укажите минуты от 0 до 59')}
                  </p>
                </div>
                <DigitColumn
                  part="hours"
                  input={hours}
                  other={minutes}
                  value={draft}
                  onChange={setDraft}
                  onAccept={accept}
                  errorId={errorId}
                />
                <span className="clock-colon" aria-hidden="true">
                  :
                </span>
                <DigitColumn
                  part="minutes"
                  input={minutes}
                  other={hours}
                  value={draft}
                  onChange={setDraft}
                  onAccept={accept}
                  errorId={errorId}
                />
              </div>
              <div className="clock-quarters" role="group" aria-label="Быстрый выбор минут">
                {['00', '15', '30', '45'].map((m) => (
                  <Button
                    key={m}
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={m + ' минут'}
                    aria-pressed={!!draft.minutes && draft.minutes.padStart(2, '0') === m}
                    onClick={() => setDraft({ ...draft, minutes: m })}
                  >
                    :{m}
                  </Button>
                ))}
              </div>
              <div className="clock-actions">
                <Button type="button" size="sm" variant="ghost" onClick={() => setDraft(null)}>
                  Отмена
                </Button>
                <Button type="button" size="sm" onClick={accept}>
                  <Check />
                  Готово
                </Button>
              </div>
            </div>
          </PopoverContent>
        )}
      </Popover>
    </span>
  )
}
