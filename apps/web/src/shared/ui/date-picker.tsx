import { useId, useState, type Ref } from 'react'
import { format, parse } from 'date-fns'
import { ru } from 'react-day-picker/locale'
import { CalendarIcon, ChevronDown, XIcon } from '@/shared/ui/pen-icons'
import { cn } from '@/shared/lib/cn'
import { Button } from './button'
import { Calendar } from './calendar'
import { Popover, PopoverContent, PopoverTrigger } from './popover'
import { TimePicker } from './time-picker'

const DATE_FORMAT = 'yyyy-MM-dd'

function toDate(value: string): Date | undefined {
  if (!value) return undefined
  const d = parse(value.slice(0, 10), DATE_FORMAT, new Date())
  return Number.isNaN(d.getTime()) ? undefined : d
}

// Let the popover acquire the focus scope before moving to the selected or current day.
function focusDay(event: Event) {
  const day = (event.currentTarget as HTMLElement).querySelector<HTMLElement>('.rdp-day_button[tabindex="0"]')
  if (!day) return
  event.preventDefault()
  day.focus()
}

interface DatePickerProps {
  id?: string
  ref?: Ref<HTMLButtonElement>
  /** YYYY-MM-DD или пустая строка */
  value: string
  onChange: (value: string) => void
  placeholder?: string
  clearable?: boolean
  invalid?: boolean
  descriptionId?: string
  className?: string
}

function ClearDate({ target, onClear, empty }: { target: string; onClear: () => void; empty: boolean }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      className="clear-date"
      inert={empty}
      aria-hidden={empty || undefined}
      disabled={empty}
      aria-label="Очистить дату"
      onClick={() => {
        document.getElementById(target)?.focus()
        onClear()
      }}
    >
      <XIcon />
    </Button>
  )
}

/** Значение хранится как локальная календарная дата YYYY-MM-DD. */
export function DatePicker({
  id,
  ref,
  value,
  onChange,
  placeholder = 'Выберите дату',
  clearable,
  invalid,
  descriptionId,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const selected = toDate(value)
  const dateId = useId()
  const triggerId = id ?? dateId
  const year = new Date().getFullYear()
  function pick(date: Date) {
    onChange(format(date, DATE_FORMAT))
    setOpen(false)
  }

  return (
    <div className={cn('date-box flex min-w-0 items-center gap-1', className)}>
      <Popover modal open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={triggerId}
            ref={ref}
            type="button"
            variant="outline"
            aria-invalid={invalid || undefined}
            aria-describedby={[dateId + '-value', descriptionId].filter(Boolean).join(' ')}
            className={cn('min-w-0 flex-1 justify-start font-normal', !selected && 'text-muted-foreground')}
          >
            <CalendarIcon className="size-4" />
            <span className="full-date" id={dateId + '-value'}>
              {selected ? format(selected, 'd MMMM yyyy', { locale: ru }) : placeholder}
            </span>
            {!selected && <ChevronDown className="empty-date" />}
            {selected && (
              <>
                <span className="short-date" aria-hidden="true">
                  {format(selected, 'd MMM yyyy', { locale: ru })}
                </span>
                <span className="numeric-date" aria-hidden="true">
                  {format(selected, 'dd.MM.yyyy')}
                </span>
              </>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="date-picker"
          align="start"
          collisionPadding={8}
          sideOffset={6}
          aria-label="Выбор даты"
          onOpenAutoFocus={focusDay}
        >
          <Calendar
            mode="single"
            locale={ru}
            selected={selected}
            defaultMonth={selected}
            captionLayout="dropdown"
            startMonth={new Date(Math.min(year - 100, selected?.getFullYear() ?? year), 0)}
            endMonth={new Date(Math.max(year + 100, selected?.getFullYear() ?? year), 11)}
            onSelect={(date) => {
              if (date) pick(date)
              else setOpen(false)
            }}
          />
          <button type="button" className="pick-today" onClick={() => pick(new Date())}>
            Сегодня
          </button>
        </PopoverContent>
      </Popover>
      {clearable && <ClearDate empty={!value} target={triggerId} onClear={() => onChange('')} />}
    </div>
  )
}

interface DateTimePickerProps extends Omit<DatePickerProps, 'value' | 'onChange'> {
  /** yyyy-MM-ddTHH:mm (локальное время) или пустая строка */
  value: string
  onChange: (value: string) => void
  /** Время по умолчанию при выборе даты */
  defaultTime?: string
  timeLabel?: string
  hideTime?: boolean
}

/** Дата + время: значение в формате datetime-local (yyyy-MM-ddTHH:mm) */
export function DateTimePicker({
  value,
  onChange,
  defaultTime = '09:00',
  timeLabel = 'Время',
  hideTime,
  id,
  clearable,
  ...rest
}: DateTimePickerProps) {
  const generated = useId()
  const triggerId = id ?? generated
  const date = value.slice(0, 10)
  const time = value.slice(11, 16)

  return (
    <div className="nb-date" data-hide-time={hideTime || undefined} data-clearable={clearable && !!date}>
      <DatePicker
        {...rest}
        id={triggerId}
        className="flex-1"
        value={date}
        onChange={(d) => onChange(d ? `${d}T${time || defaultTime}` : '')}
      />
      <TimePicker
        aria-label={timeLabel}
        aria-invalid={rest.invalid || undefined}
        aria-describedby={rest.descriptionId}
        value={time}
        inert={hideTime}
        disabled={hideTime || !date}
        onChange={(next) => onChange(`${date}T${next}`)}
      />
      {clearable && <ClearDate empty={!value} target={triggerId} onClear={() => onChange('')} />}
    </div>
  )
}
