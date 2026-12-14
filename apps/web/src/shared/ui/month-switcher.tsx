import { useRef, useState } from 'react'
import { currentMonth, fmtDayMonth, monthTitle, shiftMonth, todayLocalDate } from '@/shared/lib/format'
import { animateUnlessReduced } from '@/shared/lib/motion'
import { ChevronDown, ChevronLeft, ChevronRight } from './pen-icons'
import { PenTrace } from './pen-trace'
import { InkText } from './ink-text'
import { BrushLabel, PaperSurface } from './paper-surface'
import { Popover, PopoverContent, PopoverTrigger } from './popover'

const leaf = 'M4 10Q3 5 9 5l17-1q5 .5 5 6l-.6 17q0 5-6 5l-16-.3Q3 32 3.6 26Z'

interface MonthSwitcherProps {
  month: string
  onChange: (month: string) => void
  onToday: () => void
}

function TurnButton({
  next = false,
  year = false,
  disabled,
  onClick,
}: {
  next?: boolean
  year?: boolean
  disabled: boolean
  onClick: () => void
}) {
  const Arrow = next ? ChevronRight : ChevronLeft
  const trail = useRef<SVGPathElement>(null)
  function turn() {
    const line = trail.current!
    if (!line.getAnimations().length) {
      animateUnlessReduced(
        line,
        { strokeDashoffset: [1.18, 0, 0, -1.18] },
        {
          duration: 260,
          easing: 'cubic-bezier(.15,.55,.31,1)',
        },
      )
    }
    onClick()
  }
  return (
    <button
      type="button"
      className={year ? undefined : 'flip-arrow'}
      disabled={disabled}
      aria-label={(next ? 'Следующий' : 'Предыдущий') + (year ? ' год' : ' месяц')}
      onClick={turn}
    >
      <PaperSurface seed={next ? 'next' : 'prev'} trace />
      <Arrow>
        <path
          ref={trail}
          pathLength="1"
          strokeDasharray="1.03 2"
          strokeDashoffset="1.18"
          strokeWidth="2.4"
          d={next ? 'M2.4 12.5Q9 11.6 15.4 12' : 'M21.5 12.4Q15 11.6 8.5 12'}
        />
      </Arrow>
    </button>
  )
}

function MonthPicker({ month, onChange }: Pick<MonthSwitcherProps, 'month' | 'onChange'>) {
  const [year, setYear] = useState(() => Number(month.slice(0, 4)))
  const today = currentMonth()

  return (
    <>
      <div className="flip-year">
        <TurnButton year onClick={() => setYear(year - 1)} disabled={year <= 1} />
        <strong aria-live="polite">
          <InkText align="center">{year}</InkText>
        </strong>
        <TurnButton year next onClick={() => setYear(year + 1)} disabled={year >= 9999} />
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
      <TurnButton onClick={() => onChange(shiftMonth(month, -1))} disabled={month === '0001-01'} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" className="flip-title" aria-label={'Выбрать месяц, ' + title}>
            <strong aria-live="polite">
              <BrushLabel>
                <InkText align="center">{title}</InkText>
              </BrushLabel>
            </strong>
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
      <TurnButton next onClick={() => onChange(shiftMonth(month, 1))} disabled={month === '9999-12'} />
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
          <path fill="white" d={leaf} />
          <path fill="#ffb5c7" d="M4 11Q3 5 9 5l17-1q5 .5 5 6Z" />
          <path d="m6 11 2.4-5m5 4.8 2.3-5m2.8 4.6L21 5m5.9 5 2-4" stroke="#e96689" strokeWidth="1.25" />
          <path fill="none" stroke="currentColor" strokeWidth="2" d={leaf} />
          <PenTrace d={leaf} color="#075586" width={2.4} />
          <path stroke="#124669" strokeLinecap="round" strokeWidth="2.7" d="m10 2 .3 6m14-6-.2 6" />
          <text x="17" y="27" textAnchor="middle" fill="currentColor" fontWeight="950" fontSize="16">
            {Number(today.slice(-2))}
          </text>
        </svg>
      </button>
    </div>
  )
}
