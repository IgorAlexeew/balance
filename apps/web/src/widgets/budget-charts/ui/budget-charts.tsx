import { useState } from 'react'
import type { BudgetSummaryDTO } from '@balance/contracts'
import { fmtDayMonth, formatMoney } from '@/shared/lib/format'
import { Sparks } from '@/shared/ui/notebook'
import { CategoryIcon } from '@/entities/transaction'
const colors = ['#145982', '#ea849b', '#58b596', '#6abadd', '#4784a2', '#f1abb7', '#85c5b3']
export function BudgetCharts({ summary }: { summary: BudgetSummaryDTO }) {
  const expenses = summary.byCategory.filter((c) => c.type === 'expense').sort((a, b) => b.total - a.total)
  const max = Math.max(1, ...summary.byDay.map((d) => d.expense))
  const [day, pick] = useState<number>()
  const current = summary.byDay.find((d) => d.day === day) ?? summary.byDay.find((d) => d.expense === max)
  const date = (day: number) => fmtDayMonth(summary.month + '-' + String(day).padStart(2, '0'))
  return (
    <div className="spending">
      <section>
        <h2>
          Куда ушли деньги <Sparks />
        </h2>
        <ul>
          {expenses.map((c, i) => (
            <li key={c.category}>
              <CategoryIcon category={c.category} />
              <div>
                <div>
                  <b>{c.category}</b>
                  <strong>{formatMoney(c.total)}</strong>
                </div>
                <div
                  className="amount-line"
                  aria-label={Math.round((100 * c.total) / summary.totalExpense) + '%'}
                >
                  <svg
                    aria-hidden="true"
                    width={(100 * c.total) / summary.totalExpense + '%'}
                    height="10"
                    viewBox="0 0 300 10"
                    preserveAspectRatio="none"
                  >
                    <path
                      fill={colors[i % colors.length]}
                      d="M1 3Q40 1 77 2T188 1Q241 -1 300 2L299 8Q258 6 169 8T1 8Z"
                    />
                  </svg>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="daily-spend">
        <h2>Расходы по дням</h2>
        <p aria-live="polite">
          {current && (
            <>
              <b>{date(current.day)}</b> <strong>{formatMoney(current.expense)}</strong>
            </>
          )}
        </p>
        <div className="paint-bars" role="group" aria-label="Сумма расходов за каждый день">
          {summary.byDay.map((d) => (
            <button
              type="button"
              key={d.day}
              aria-pressed={d.day === current?.day}
              aria-label={date(d.day) + ', ' + formatMoney(d.expense)}
              onClick={() => pick(d.day)}
              onPointerEnter={() => pick(d.day)}
              onFocus={() => pick(d.day)}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 12 100"
                preserveAspectRatio="none"
                style={{ height: (d.expense / max) * 100 + '%' }}
              >
                <path fill="currentColor" d="M1 100Q0 77 1 44L.7 2Q3-1 11 1Q12 56 10.8 100Z" />
              </svg>
              {d.day % 5 === 1 && <span>{d.day}</span>}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
