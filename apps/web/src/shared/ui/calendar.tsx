import { memo, useRef, useState, useLayoutEffect, type ComponentProps } from 'react'
import { animateUnlessReduced } from '@/shared/lib/motion'
import { DayPicker, DayButton, useDayPicker, type DropdownProps } from 'react-day-picker'
import { format } from 'date-fns'
import { ru } from 'react-day-picker/locale'
import { Select as SelectPrimitive } from 'radix-ui'
import { CheckIcon, ChevronLeft, ChevronRight } from './pen-icons'
import { usePenStroke } from './use-pen-stroke'
import { Select, SelectContent, SelectTrigger, SelectValue } from './select'

// Dates are submitted by DatePicker. These two lists need Radix's keyboard
// search and roving focus, but building a second native option for every
// year would stall the first frame of the calendar. Supply plain text.
const CalendarOptions = memo(
  function CalendarOptions({ options }: Pick<DropdownProps, 'options'>) {
    return options?.map((option) => (
      <SelectPrimitive.Item
        key={option.value}
        data-slot="select-item"
        aria-labelledby={undefined}
        textValue={option.label}
        disabled={option.disabled}
        value={String(option.value)}
      >
        <span data-slot="select-item-text">{option.label}</span>
        <SelectPrimitive.ItemIndicator data-slot="select-item-indicator" className="absolute right-3">
          <CheckIcon className="size-4" />
        </SelectPrimitive.ItemIndicator>
      </SelectPrimitive.Item>
    ))
  },
  ({ options: a }, { options: b }) =>
    a === b ||
    (a?.length === b?.length &&
      !!a?.every(
        (option, i) =>
          option.value === b?.[i]?.value &&
          option.label === b[i]?.label &&
          option.disabled === b[i]?.disabled,
      )),
)

function CalendarDropdown({ part, options, value, disabled }: DropdownProps & { part: 'month' | 'year' }) {
  const { months, goToMonth } = useDayPicker()
  // A click opens the list directly. Tab also prepares it so Radix can
  // match the first typed digit before the menu is opened.
  const [ready, setReady] = useState(false)
  const prepareOptions = () => setReady(true)
  const date = months[0]!.date
  const label = part === 'month' ? 'Месяц' : 'Год'
  return (
    <Select
      onOpenChange={prepareOptions}
      disabled={disabled}
      value={String(value)}
      onValueChange={(selected) => {
        const year = part === 'year' ? Number(selected) : date.getFullYear()
        const month = part === 'month' ? Number(selected) : date.getMonth()
        goToMonth(new Date(year, month, 1))
      }}
    >
      <SelectTrigger aria-label={label} size="sm" onFocus={prepareOptions}>
        <SelectValue>{options?.find((option) => option.value === Number(value))?.label}</SelectValue>
      </SelectTrigger>
      <SelectContent data-part={part} className="calendar-options" aria-label={label}>
        {ready && <CalendarOptions options={options} />}
      </SelectContent>
    </Select>
  )
}

function MonthSelect(props: DropdownProps) {
  return <CalendarDropdown {...props} part="month" />
}

function YearSelect(props: DropdownProps) {
  return <CalendarDropdown {...props} part="year" />
}

/** The same pencil circles today's date and the days chosen for a reminder. */
export function DateCircle({ selected = true }: { selected?: boolean }) {
  const stroke = usePenStroke(selected)
  return (
    <svg className="day-circle" viewBox="0 0 42 42" aria-hidden="true" focusable="false">
      <path
        d="M27 3C14-2 2 9 2.7 22.4c.5 10 8.6 17 20 17 11-.1 18.3-9.4 16.7-21C38 8 30 1 18 2.6"
        {...stroke}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="2.3"
      />
    </svg>
  )
}

function CalendarDayButton(props: ComponentProps<typeof DayButton>) {
  return (
    <DayButton {...props} aria-current={props.modifiers.today ? 'date' : undefined}>
      {props.modifiers.today && <DateCircle />}
      {props.children}
    </DayButton>
  )
}

// The weekdays stay printed. Only the six lines of dates are written again,
// in the direction in which the user navigated, even by keyboard.
function CalendarWeeks(props: ComponentProps<'tbody'>) {
  const { months } = useDayPicker()
  const month = months[0]!.date.getTime()
  const previous = useRef(month)
  const weeks = useRef<HTMLTableSectionElement>(null)
  useLayoutEffect(() => {
    const last = previous.current
    previous.current = month
    if (month === last || !weeks.current) return
    const forward = month > last
    const ink = `linear-gradient(${forward ? 105 : -105}deg,#000 43%,#0004 54%)`
    const animation = animateUnlessReduced(
      weeks.current,
      {
        maskImage: [ink, ink],
        maskSize: ['280% 160%', '280% 160%'],
        maskPosition: forward ? ['100% 50%', '0% 50%'] : ['0% 50%', '100% 50%'],
      },
      { duration: 220, easing: 'cubic-bezier(.15,.55,.3,1)' },
    )
    return () => animation?.cancel()
  }, [month])
  return <tbody {...props} ref={weeks} />
}

/** Keep DayPicker's grid, roving focus and date arithmetic. Only the visible controls use paper and ink. */
function Calendar({ components, labels, formatters, ...props }: ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      locale={ru}
      data-slot="calendar"
      navLayout="around"
      showOutsideDays
      fixedWeeks
      labels={{
        labelNext: () => 'Следующий месяц',
        labelPrevious: () => 'Предыдущий месяц',
        labelNav: () => 'Выбор месяца',
        labelDayButton: (day, modifiers) =>
          [
            format(day, 'EEEE, d MMMM yyyy', { locale: ru }),
            modifiers.today && 'сегодня',
            modifiers.selected && 'выбрано',
          ]
            .filter(Boolean)
            .join(', '),
        ...labels,
      }}
      formatters={{
        formatMonthDropdown: (date) => format(date, 'LLLL', { locale: ru }),
        ...formatters,
      }}
      components={{
        Chevron: ({ orientation }) => (orientation === 'left' ? <ChevronLeft /> : <ChevronRight />),
        DayButton: CalendarDayButton,
        Weeks: CalendarWeeks,
        MonthsDropdown: MonthSelect,
        YearsDropdown: YearSelect,
        ...components,
      }}
      {...props}
    />
  )
}

export { Calendar, CalendarDayButton }
