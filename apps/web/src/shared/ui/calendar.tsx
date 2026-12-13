import type { ComponentProps } from 'react'
import { DayPicker, DayButton, useDayPicker, type DropdownProps } from 'react-day-picker'
import { format } from 'date-fns'
import { ru } from 'react-day-picker/locale'
import { ChevronLeft, ChevronRight } from './pen-icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select'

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
        {options?.map((option) => (
          <SelectItem key={option.value} disabled={option.disabled} value={String(option.value)}>
            {option.label}
          </SelectItem>
        ))}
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
        MonthsDropdown: MonthSelect,
        YearsDropdown: YearSelect,
        ...components,
      }}
      {...props}
    />
  )
}

export { Calendar, CalendarDayButton }
