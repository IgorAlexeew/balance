import { useLayoutEffect, useRef, useState } from 'react'
import type { BudgetSummaryDTO } from '@balance/contracts'
import { CategoryIcon } from '@/entities/transaction'
import { fmtDayMonth, formatMoney } from '@/shared/lib/format'
import { animateUnlessReduced } from '@/shared/lib/motion'
import { Sparks } from '@/shared/ui/notebook'
import { PaperSurface } from '@/shared/ui/paper-surface'
import { ChevronLeft, ChevronRight } from '@/shared/ui/pen-icons'

/** Draw the original pencil tile once across the plot. A separate pattern in
 * every clipped column stalls the first frame and restarts the grain at each tip. */
function ChartHatch() {
  return (
    <svg aria-hidden="true" className="chart-hatch">
      <g transform="rotate(28) scale(1.06)" color="rgb(255 255 255 / 32%)">
        <use href="#hover-hatch-strokes" />
        <use href="#hover-hatch-strokes" y="-164" />
        <use href="#hover-hatch-strokes" x="222" />
        <use href="#hover-hatch-strokes" x="222" y="-164" />
        <use href="#hover-hatch-strokes" x="222" y="-328" />
        <use href="#hover-hatch-strokes" x="444" y="-164" />
        <use href="#hover-hatch-strokes" x="444" y="-328" />
      </g>
    </svg>
  )
}

/** A short line links the old and new marks. The day and amount change at once. */
function DayTrace({ from, to, count }: { from: number; to: number; count: number }) {
  const trace = useRef<SVGSVGElement>(null)
  useLayoutEffect(() => {
    if (from === to) return
    const motion = animateUnlessReduced(
      trace.current!,
      {
        strokeDashoffset: ['1', '0', '-1'],
        opacity: [0.55, 1, 0],
        offset: [0, 0.34, 1],
      },
      { duration: 230 },
    )
    return () => motion?.cancel()
  }, [from, to])
  const x = (index: number) => (1000 * (index + 0.5)) / count
  const start = x(from),
    end = x(to)
  return (
    <svg
      ref={trace}
      aria-hidden="true"
      className="day-trace"
      viewBox="0 0 1000 18"
      preserveAspectRatio="none"
    >
      <path
        pathLength="1"
        vectorEffect="non-scaling-stroke"
        d={`M${start} 11 Q${(start + end) / 2} -1 ${end} 8`}
      />
    </svg>
  )
}

function SpendingByDay({ summary }: { summary: BudgetSummaryDTO }) {
  const { month, byDay } = summary
  const max = Math.max(1, ...byDay.map((d) => d.expense))
  const [picked, setPicked] = useState<{ from: number; day: number }>()
  const index = picked?.day ?? byDay.findIndex((d) => d.expense === max)
  const pick = (day: number) => {
    if (day !== index && day >= 0 && day < byDay.length) setPicked({ from: index, day })
  }
  const current = byDay[index]
  if (!current) return null
  const date = fmtDayMonth(month + '-' + String(current.day).padStart(2, '0'))
  const amount = formatMoney(current.expense)

  return (
    <section className="daily-spend" aria-label="Расходы по дням">
      <h2>Расходы по дням</h2>
      <div className="paint-bars" style={{ '--days': byDay.length } as React.CSSProperties}>
        {byDay.map(({ day, expense }) => (
          <span key={day} aria-hidden="true" data-selected={current.day === day}>
            {expense > 0 && <i style={{ height: (expense / max) * 100 + '%' }} />}
            {(day === 1 || (day % 5 === 0 && byDay.length - day >= 3) || day === byDay.length) && (
              <b>{day}</b>
            )}
          </span>
        ))}
        <ChartHatch />
        <DayTrace from={picked?.from ?? index} to={index} count={byDay.length} />
        <input
          type="range"
          min="0"
          max={byDay.length - 1}
          value={index}
          aria-label="День месяца"
          aria-valuetext={date + ', ' + amount}
          onChange={(e) => pick(e.currentTarget.valueAsNumber)}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse' || e.buttons) return
            const box = e.currentTarget.getBoundingClientRect()
            const day = Math.floor(((e.clientX - box.left) * byDay.length) / box.width)
            pick(day)
          }}
        />
      </div>
      <div className="day-reading" data-wide={formatMoney(max).length > 10}>
        <button
          type="button"
          aria-label="Предыдущий день"
          disabled={index === 0}
          onClick={() => pick(index - 1)}
        >
          <PaperSurface seed="previous-day" />
          <ChevronLeft />
        </button>
        <p aria-live="polite" aria-atomic="true">
          <span>{date}</span> <strong>{amount}</strong>
        </p>
        <button
          type="button"
          aria-label="Следующий день"
          disabled={index === byDay.length - 1}
          onClick={() => pick(index + 1)}
        >
          <PaperSurface seed="next-day" />
          <ChevronRight />
        </button>
      </div>
    </section>
  )
}

export function BudgetCharts({ summary }: { summary: BudgetSummaryDTO }) {
  const expenses = summary.byCategory.filter((c) => c.type === 'expense').sort((a, b) => b.total - a.total)
  return (
    <>
      <SpendingByDay summary={summary} />
      <section className="by-category">
        <h2>
          Куда ушли деньги <Sparks />
        </h2>
        <ul>
          {expenses.map(({ category, total }) => {
            const percent = (total / summary.totalExpense) * 100
            return (
              <li key={category}>
                <CategoryIcon category={category} />
                <div>
                  <div className="category-amount">
                    <b>{category}</b>
                    <small>
                      {percent < 1 ? '<1' : percent > 99 && percent < 100 ? '>99' : Math.round(percent)}%
                    </small>
                    <strong>{formatMoney(total)}</strong>
                  </div>
                  <div className="amount-line" aria-hidden="true">
                    <svg style={{ width: percent + '%' }}>
                      <rect width="100%" height="100%" fill="url(#hover-hatch-light)" />
                    </svg>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
