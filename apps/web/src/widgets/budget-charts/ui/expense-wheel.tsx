import { useId, useMemo, useState, type CSSProperties } from 'react'
import type { BudgetSummaryDTO } from '@balance/contracts'
import { usePenStroke } from '@/shared/ui/use-pen-stroke'
import { CategoryIcon } from '@/entities/transaction'
import { formatMoney, plural } from '@/shared/lib/format'
import { BrushLabel, PaperSurface } from '@/shared/ui/paper-surface'
import { ChevronDown } from '@/shared/ui/pen-icons'

const paint = [
  '#65c5ef',
  '#ff92ac',
  '#65d4b0',
  '#ffca64',
  '#b5a0ed',
  '#6dd5dc',
  '#ffa477',
  '#8caeee',
  '#b1d974',
  '#eaa8df',
  '#8dd8f5',
  '#ff9993',
  '#7fe1c4',
]
const turn = Math.PI * 2

// The two edges take slightly different paths. Adjacent slices share their
// endpoints, so a hairline category keeps its true angle even at high zoom.
function point(angle: number, radius: number) {
  const grain = 1.15 * Math.cos(angle * 3 + radius) + 0.6 * Math.sin(angle * 7) + 0.35 * Math.cos(angle * 13)
  const r = radius + grain
  return (120 + r * Math.sin(angle)).toFixed(3) + ' ' + (120 - r * Math.cos(angle)).toFixed(3)
}

function arc(start: number, end: number, radius: number) {
  const steps = Math.max(1, Math.ceil(Math.abs(end - start) * 5))
  const step = (end - start) / steps
  let d = point(start, radius)
  for (let i = 1; i <= steps; i++) {
    const a = start + i * step
    d += 'Q' + point(a - step / 2, radius / Math.cos(step / 2)) + ' ' + point(a, radius)
  }
  return d
}

const wheelPass = 'M' + arc(0, turn, 90) + 'Z'
const ring = 'M' + arc(0, turn, 108) + 'ZM' + arc(turn, 0, 70) + 'Z'

function splitExpenses({ byCategory, totalExpense }: BudgetSummaryDTO) {
  let sum = 0
  return byCategory
    .filter((c) => c.type === 'expense')
    .sort((a, b) => b.total - a.total)
    .map(({ category, total, count }, i) => {
      const percent = (total / totalExpense) * 100
      const start = turn * (sum / totalExpense)
      sum += total
      const end = turn * (sum / totalExpense)
      return {
        category,
        amount: formatMoney(total),
        count,
        color: paint[i % paint.length],
        percent: (percent < 1 ? '<1' : percent > 99 && percent < 100 ? '>99' : Math.round(percent)) + '%',
        slice: 'M' + arc(start, end, 108) + 'L' + arc(end, start, 70) + 'Z',
        edge: 'M' + arc(start - 0.025, end + 0.025, 114),
      }
    })
}

function SliceEdge({ d, active }: { d: string; active: boolean }) {
  const stroke = usePenStroke(active)
  return <path className="slice-edge" {...stroke} d={d} />
}

export interface ChartProps {
  summary: BudgetSummaryDTO
  selected?: string
  onCategory?: (value: string) => void
}

export function ExpenseWheel({ summary, selected, onCategory }: ChartProps) {
  const brush = useId()
  const expenses = useMemo(() => splitExpenses(summary), [summary])
  const [preview, setPreview] = useState<string>()
  const chosen = expenses.find((c) => c.category === selected)
  const active = expenses.find((c) => c.category === preview) ?? chosen
  const count = expenses.reduce((n, c) => n + c.count, 0)
  const countLabel = plural(count, 'трата', 'траты', 'трат')
  const single = expenses.length === 1

  return (
    <section className="by-category" data-single={single}>
      <h2>Куда ушли деньги</h2>
      {!single && (
        <div className="expense-wheel" aria-hidden="true">
          <svg
            viewBox="0 0 240 240"
            className="expense-slices"
            data-disabled={!onCategory}
            strokeLinejoin="round"
          >
            <mask id={brush} maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="240">
              <path
                className="wheel-pass"
                d={wheelPass}
                pathLength="1"
                fill="none"
                stroke="#fff"
                strokeWidth="64"
              />
            </mask>
            <g mask={'url(#' + brush + ')'}>
              {expenses.map(({ category, slice, color, edge }) => (
                <g key={category} fill={color}>
                  <path
                    className="expense-slice"
                    d={slice}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== 'touch') setPreview(category)
                    }}
                    onPointerLeave={() => setPreview(undefined)}
                    onClick={onCategory && (() => onCategory(category))}
                  />
                  <SliceEdge active={active?.category === category} d={edge} />
                </g>
              ))}
              <path
                d={ring}
                fill="url(#hover-hatch-light)"
                fillRule="evenodd"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M37 180C58 210 88 224 118 224M153 20Q181 28 198 52M83 58Q62 71 55 95"
                stroke="currentColor"
                fill="none"
                strokeLinecap="round"
                strokeWidth="1.5"
              />
            </g>
          </svg>
          <div className="expense-caption">
            {active ? (
              <>
                <CategoryIcon category={active.category} />
                <strong>{active.percent}</strong>
                <span>{active.category}</span>
              </>
            ) : (
              <>
                <strong>{count}</strong>
                <span>{countLabel}</span>
              </>
            )}
          </div>
        </div>
      )}
      <ul>
        {expenses.map(({ category, amount, color, percent }) => (
          <li key={category}>
            <button
              type="button"
              className="category-amount"
              style={{ '--dye': color } as CSSProperties}
              aria-pressed={category === selected}
              aria-controls={onCategory && 'operations'}
              title={
                !onCategory
                  ? undefined
                  : category === selected
                    ? 'Показать все операции'
                    : 'Показать операции по категории «' + category + '»'
              }
              disabled={!onCategory}
              data-preview={active?.category === category}
              data-long={amount.length > 10}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') setPreview(category)
              }}
              onPointerLeave={() => setPreview(undefined)}
              onFocus={(e) => {
                if (e.currentTarget.matches(':focus-visible')) setPreview(category)
              }}
              onBlur={() => setPreview(undefined)}
              onClick={() => onCategory?.(category)}
            >
              <PaperSurface seed={category} />
              {single ? (
                <CategoryIcon category={category} />
              ) : (
                <span className="category-share">{percent}</span>
              )}
              <b>
                {category}
                {single && (
                  <small>
                    {count} {countLabel} · {percent}
                  </small>
                )}
              </b>
              <i aria-hidden="true" />
              <strong>{amount}</strong>
            </button>
          </li>
        ))}
      </ul>
      {onCategory && (
        <a className="category-link" data-filtered={!!chosen} href="#operations">
          <BrushLabel>
            {chosen
              ? chosen.count + ' ' + plural(chosen.count, 'операция', 'операции', 'операций')
              : 'К операциям'}
          </BrushLabel>
          <ChevronDown />
        </a>
      )}
    </section>
  )
}
