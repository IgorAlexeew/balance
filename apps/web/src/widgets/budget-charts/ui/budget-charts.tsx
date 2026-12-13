import { useState } from 'react'
import type { BudgetSummaryDTO } from '@balance/contracts'
import { CategoryIcon } from '@/entities/transaction'
import { fmtDayMonth, formatMoney } from '@/shared/lib/format'
import { Sparks } from '@/shared/ui/notebook'
import { ChevronLeft, ChevronRight } from '@/shared/ui/pen-icons'

function InkBar({ amount, total, vertical }: { amount: number; total: number; vertical?: boolean }) {
  const size = (amount / total) * 100 + '%'
  return (
    <svg aria-hidden="true" style={vertical ? { height: size } : { width: size }}>
      <rect width="100%" height="100%" fill="url(#hover-hatch-light)" />
    </svg>
  )
}

function SpendingByDay({ summary }: { summary: BudgetSummaryDTO }) {
  const { month, byDay } = summary
  const max = Math.max(1, ...byDay.map((d) => d.expense))
  const [picked, setPicked] = useState<number>()
  const index = picked ?? byDay.findIndex((d) => d.expense === max)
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
            {expense > 0 && <InkBar amount={expense} total={max} vertical />}
            {(day === 1 || (day % 5 === 0 && byDay.length - day >= 3) || day === byDay.length) && (
              <b>{day}</b>
            )}
          </span>
        ))}
        <input
          type="range"
          min="0"
          max={byDay.length - 1}
          value={index}
          aria-label="День месяца"
          aria-valuetext={date + ', ' + amount}
          onChange={(e) => setPicked(e.currentTarget.valueAsNumber)}
          onPointerMove={(e) => {
            if (e.pointerType !== 'mouse' || e.buttons) return
            const box = e.currentTarget.getBoundingClientRect()
            const day = Math.floor(((e.clientX - box.left) * byDay.length) / box.width)
            if (day >= 0 && day < byDay.length) setPicked(day)
          }}
        />
      </div>
      <div className="day-reading">
        <button
          type="button"
          aria-label="Предыдущий день"
          disabled={index === 0}
          onClick={() => setPicked(index - 1)}
        >
          <ChevronLeft />
        </button>
        <p aria-live="polite" aria-atomic="true">
          <span>{date}</span> <strong>{amount}</strong>
        </p>
        <button
          type="button"
          aria-label="Следующий день"
          disabled={index === byDay.length - 1}
          onClick={() => setPicked(index + 1)}
        >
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
                <span className="category-stamp">
                  <CategoryIcon category={category} />
                </span>
                <div>
                  <div className="category-amount">
                    <b>{category}</b>
                    <small>
                      {percent < 1 ? '<1' : percent > 99 && percent < 100 ? '>99' : Math.round(percent)}%
                    </small>
                    <strong>{formatMoney(total)}</strong>
                  </div>
                  <div className="amount-line" aria-hidden="true">
                    <InkBar amount={total} total={summary.totalExpense} />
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
