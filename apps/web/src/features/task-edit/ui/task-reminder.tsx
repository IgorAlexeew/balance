import { useRef } from 'react'
import { pageMotion } from '@/shared/lib/motion'
import { Controller, useWatch, type UseFormReturn } from 'react-hook-form'
import { REMINDER_TYPES } from '@balance/contracts'
import { describeOffset, describeWeekdays, REMINDER_TYPE_LABELS } from '@/entities/task'
import { fmtDateTime, WEEKDAY_FULL, WEEKDAY_SHORT } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { DateCircle } from '@/shared/ui/calendar'
import { DateTimePicker } from '@/shared/ui/date-picker'
import { Field, FieldDescription, FieldError, FieldTitle, FieldLabel } from '@/shared/ui/field'
import { TimePicker } from '@/shared/ui/time-picker'
import { BellRing, CalendarDays, Clock, RefreshCw, Sun } from '@/shared/ui/pen-icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { DEFAULT_TIME, NO_REMINDER, type TaskFormValues } from '../model/task-form'

const OFFSET_PRESETS = ['15', '30', '60', '120', '240', '1440', '2880', '10080']

function ReminderIcon({ type }: { type: TaskFormValues['reminder']['type'] }) {
  switch (type) {
    case 'morning':
      return <Sun />
    case 'daily':
      return <RefreshCw />
    case 'weekly':
      return <CalendarDays />
    case 'at_deadline':
      return <BellRing />
    case 'once':
      return <Clock />
    case 'before':
      return (
        <Clock>
          <path d="M3 5.7Q5 3 8 1.8M2.9 5.7l-.3-3.8M3 5.7l3.8.4" stroke="#cf3d62" strokeWidth="2.3" />
        </Clock>
      )
    default:
      return (
        <BellRing>
          <path d="M3 3.2l18 17.4" stroke="white" strokeWidth="4.3" />
          <path d="M3 3.2l18 17.4" stroke="currentColor" strokeWidth="2.3" />
        </BellRing>
      )
  }
}

function reminderHint(r: TaskFormValues['reminder']): string | null {
  switch (r.type) {
    case 'at_deadline':
      return 'Напомним в момент наступления срока'
    case 'before':
      return `Напомним за ${describeOffset(Number(r.offset))} до срока`
    case 'weekly':
      return r.days.length && r.time ? `По ${describeWeekdays(r.days)} в ${r.time}` : null
    case 'once':
      return r.fireAt ? `Один раз — ${fmtDateTime(new Date(r.fireAt).toISOString())}` : null
    default:
      return null
  }
}

export function TaskReminder({ form }: { form: UseFormReturn<TaskFormValues> }) {
  const reminder = useWatch({ control: form.control, name: 'reminder' })
  const offsetOptions = OFFSET_PRESETS.includes(reminder.offset)
    ? OFFSET_PRESETS
    : [reminder.offset, ...OFFSET_PRESETS]

  const showTime = reminder.type === 'daily' || reminder.type === 'morning' || reminder.type === 'weekly'
  const hint = reminderHint(reminder)
  const options = useRef<HTMLDivElement>(null)
  function revealOptions() {
    // Validation can add a second line to a freshly selected weekly reminder.
    // Wait for that line's real height before aligning the time with the footer.
    requestAnimationFrame(async () => {
      const area = options.current
      if (!area?.childElementCount) return
      const messages = Array.from(area.querySelectorAll('[data-slot="field-error"]'))
      await Promise.allSettled(messages.flatMap((message) => message.getAnimations().map((a) => a.finished)))
      if (area.isConnected && area.childElementCount) {
        area.scrollIntoView({ block: 'nearest', behavior: pageMotion.matches ? 'smooth' : 'instant' })
      }
    })
  }

  return (
    <>
      <Controller
        name="reminder.type"
        control={form.control}
        render={({ field }) => (
          <Field>
            <FieldLabel htmlFor="task-reminder">Напоминание</FieldLabel>
            <Select
              value={field.value}
              onValueChange={(v) => {
                field.onChange(v)
                const time = DEFAULT_TIME[v]
                if (time) form.setValue('reminder.time', time)
                if (form.formState.isSubmitted) void form.trigger(['deadline', 'reminder'])
                revealOptions()
              }}
            >
              <SelectTrigger
                id="task-reminder"
                aria-describedby={hint ? 'task-reminder-hint' : undefined}
                className="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="reminder-menu" aria-label="Напоминание">
                <SelectItem value={NO_REMINDER} textValue="Без напоминания">
                  <ReminderIcon type={NO_REMINDER} />
                  Без напоминания
                </SelectItem>
                {REMINDER_TYPES.map((t) => (
                  <SelectItem key={t} value={t} textValue={REMINDER_TYPE_LABELS[t]}>
                    <ReminderIcon type={t} />
                    {REMINDER_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hint && (
              <FieldDescription id="task-reminder-hint" aria-live="polite">
                {hint}
              </FieldDescription>
            )}
          </Field>
        )}
      />

      <div ref={options} className="reminder-options">
        {reminder.type === 'before' && (
          <Controller
            name="reminder.offset"
            control={form.control}
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="task-reminder-offset">За сколько напомнить</FieldLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="task-reminder-offset" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent aria-label="За сколько напомнить">
                    {offsetOptions.map((o) => (
                      <SelectItem key={o} value={o}>
                        За {describeOffset(Number(o))}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          />
        )}

        {reminder.type === 'weekly' && (
          <Controller
            name="reminder.days"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                aria-labelledby="task-days-title"
                aria-describedby={fieldState.invalid ? 'task-days-error' : undefined}
              >
                <FieldTitle id="task-days-title">Дни недели</FieldTitle>
                <div className="task-week">
                  {WEEKDAY_SHORT.map((label, i) => {
                    const day = i + 1
                    const active = field.value.includes(day)
                    return (
                      <Button
                        key={day}
                        ref={day === 1 ? field.ref : undefined}
                        type="button"
                        variant={active ? 'default' : 'outline'}
                        size="icon"
                        aria-pressed={active}
                        aria-label={label + ', ' + WEEKDAY_FULL[i]}
                        aria-describedby={fieldState.invalid ? 'task-days-error' : undefined}
                        onClick={() => {
                          field.onChange(
                            active ? field.value.filter((d) => d !== day) : [...field.value, day],
                          )
                          if (!hint) revealOptions()
                        }}
                      >
                        <DateCircle selected={active} />
                        {label}
                      </Button>
                    )
                  })}
                </div>
                <FieldError id="task-days-error" errors={[fieldState.error]} />
              </Field>
            )}
          />
        )}

        {showTime && (
          <Controller
            name="reminder.time"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field className="reminder-time" data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="task-reminder-time">Время</FieldLabel>
                <TimePicker
                  {...field}
                  id="task-reminder-time"
                  aria-describedby={fieldState.invalid ? 'task-time-error' : undefined}
                  aria-invalid={fieldState.invalid}
                />
                <FieldError id="task-time-error" errors={[fieldState.error]} />
              </Field>
            )}
          />
        )}

        {reminder.type === 'once' && (
          <Controller
            name="reminder.fireAt"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="task-reminder-fire-at">Когда напомнить</FieldLabel>
                <DateTimePicker
                  id="task-reminder-fire-at"
                  ref={field.ref}
                  timeLabel="Время напоминания"
                  descriptionId={fieldState.invalid ? 'task-fire-error' : undefined}
                  value={field.value}
                  onChange={field.onChange}
                  invalid={fieldState.invalid}
                />
                <FieldError id="task-fire-error" errors={[fieldState.error]} />
              </Field>
            )}
          />
        )}
      </div>
    </>
  )
}
