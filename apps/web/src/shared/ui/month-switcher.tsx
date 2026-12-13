import { useRef, useState } from 'react'
import { currentMonth, fmtDayMonth, monthTitle, shiftMonth, todayLocalDate } from '@/shared/lib/format'
import { ChevronDown, ChevronLeft, ChevronRight } from './pen-icons'
import { BrushLabel, PaperSurface } from './paper-surface'
import { Popover, PopoverContent, PopoverTrigger } from './popover'

interface MonthSwitcherProps {
  month: string
  onChange: (month: string) => void
  onToday: () => void
}

function MonthPicker({ month, onChange }: Pick<MonthSwitcherProps, 'month' | 'onChange'>) {
  const [year, setYear] = useState(() => Number(month.slice(0, 4)))
  const today = currentMonth()

  return (
    <>
      <div className="flip-year">
        <button
          type="button"
          aria-label="Предыдущий год"
          onClick={() => setYear(year - 1)}
          disabled={year <= 1}
        >
          <ChevronLeft />
        </button>
        <strong aria-live="polite">{year}</strong>
        <button
          type="button"
          aria-label="Следующий год"
          onClick={() => setYear(year + 1)}
          disabled={year >= 9999}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="month-leaves">
        {Array.from({ length: 12 }, (_, i) => {
          const value = String(year).padStart(4, '0') + '-' + String(i + 1).padStart(2, '0')
          const [title = value] = monthTitle(value).split(' ')
          return (
            <button
              type="button"
              key={i}
              onClick={() => onChange(value)}
              aria-pressed={month === value}
              aria-current={value === today ? 'date' : undefined}
            >
              <PaperSurface seed={title} />
              {title}
            </button>
          )
        })}
      </div>
    </>
  )
}

export function MonthSwitcher({ month, onChange, onToday }: MonthSwitcherProps) {
  const picker = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const title = monthTitle(month)
  const today = todayLocalDate()
  return (
    <div className="flip-month">
      <button
        type="button"
        className="flip-arrow"
        aria-label="Предыдущий месяц"
        disabled={month === '0001-01'}
        onClick={() => onChange(shiftMonth(month, -1))}
      >
        <PaperSurface seed="prev" />
        <ChevronLeft />
      </button>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" className="flip-title" aria-label={'Выбрать месяц, ' + title}>
            <strong aria-live="polite">{title}</strong>
            <ChevronDown />
          </button>
        </PopoverTrigger>
        <PopoverContent
          className="month-picker"
          aria-label="Выбрать месяц"
          collisionPadding={8}
          onOpenAutoFocus={(event) => {
            const selected = picker.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
            if (selected) {
              event.preventDefault()
              selected.focus()
            }
          }}
        >
          <div className="month-index" ref={picker}>
            <MonthPicker
              month={month}
              onChange={(value) => {
                onChange(value)
                setOpen(false)
              }}
            />
          </div>
        </PopoverContent>
      </Popover>
      <button
        type="button"
        className="flip-arrow"
        aria-label="Следующий месяц"
        disabled={month === '9999-12'}
        onClick={() => onChange(shiftMonth(month, 1))}
      >
        <PaperSurface seed="next" />
        <ChevronRight />
      </button>
      <button
        type="button"
        className="flip-today"
        aria-label={'Сегодня, ' + fmtDayMonth(today)}
        title="Сегодня"
        onClick={onToday}
      >
        <span>
          <BrushLabel>Сегодня</BrushLabel>
        </span>
        <svg aria-hidden="true" viewBox="0 0 34 36" className="today-leaf">
          <path
            fill="#ffe0e8"
            stroke="currentColor"
            strokeWidth="2"
            d="M4 10Q3 5 9 5l17-1q5 .5 5 6l-.6 17q0 5-6 5l-16-.3Q3 32 3.6 26Z"
          />
          <path stroke="currentColor" strokeLinecap="round" strokeWidth="2.5" d="m10 2 .3 6m14-6-.2 6" />
          <text x="17" y="26" textAnchor="middle" fill="currentColor" fontWeight="950" fontSize="16">
            {Number(today.slice(-2))}
          </text>
        </svg>
      </button>
    </div>
  )
}
