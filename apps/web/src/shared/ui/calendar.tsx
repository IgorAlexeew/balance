import { memo, useRef, useLayoutEffect, type ComponentProps } from 'react'
import { animateUnlessReduced } from '@/shared/lib/motion'
import { DayPicker, DayButton, useDayPicker, type DropdownProps } from 'react-day-picker'
import { format } from 'date-fns'
import { ru } from 'react-day-picker/locale'
import { ChevronLeft, ChevronRight } from './pen-icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select'

// DayPicker rebuilds its options on every focus change. Reuse the unchanged
// 201-year list, including Radix's offscreen items used for keyboard search.
const CalendarOptions = memo(
  function CalendarOptions({ options }: Pick<DropdownProps, 'options'>) {
    return options?.map((option) => (
      <SelectItem key={option.value} disabled={option.disabled} value={String(option.value)}>
        {option.label}
      </SelectItem>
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
  const date = months[0]!.date
  const label = part === 'month' ? 'Месяц' : 'Год'
  return (
    <Select
      disabled={disabled}
      value={String(value)}
      onValueChange={(selected) => {
        const year = part === 'year' ? Number(selected) : date.getFullYear()
        const month = part === 'month' ? Number(selected) : date.getMonth()
        goToMonth(new Date(year, month, 1))
      }}
    >
      <SelectTrigger aria-label={label} size="sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent data-part={part} className="calendar-options" aria-label={label}>
        <CalendarOptions options={options} />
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

function CalendarDayButton(props: ComponentProps<typeof DayButton>) {
  return <DayButton {...props} aria-current={props.modifiers.today ? 'date' : undefined} />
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
