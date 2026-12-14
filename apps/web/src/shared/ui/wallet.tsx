import { useLayoutEffect, useRef } from 'react'
import { PageLink } from '@/shared/ui/page-link'
import type { BudgetSummaryDTO } from '@balance/contracts'
import { formatMoney } from '@/shared/lib/format'
import { Button } from './button'
import { RotateCcw, TrendingDown, TrendingUp } from './pen-icons'
import { animateUnlessReduced } from '@/shared/lib/motion'
import { PaintedWash } from './paper-ink'
import { WalletDrawing } from './wallet-drawing'

export function BudgetRetry({ balance, entries }: { balance?: () => void; entries?: () => void }) {
  if (!balance && !entries) return null
  const subject = balance && entries ? 'бюджет' : balance ? 'баланс' : 'операции'
  return (
    <div className="budget-retry">
      <p role="alert">Не удалось загрузить {subject}</p>
      <Button
        variant="outline"
        type="button"
        onClick={() => {
          balance?.()
          entries?.()
        }}
      >
        <RotateCcw /> Повторить загрузку
      </Button>
    </div>
  )
}

// Reveal the full-sized mark behind the amount. Only the two edges travel.
function sweep(left: number, right: number) {
  return `polygon(${left + 3}% -1%, ${right - 2}% -1%, ${right}% 28%, ${right - 3}% 51%, ${right}% 63%, ${right - 2}% 101%, ${left}% 101%, ${left + 1}% 61%, ${left}% 42%)`
}
const through = sweep(-4, 104)

/** Каждая сумма меняется целиком, без промежуточных сочетаний старых и новых цифр. */
function LedgerFigure({ amount, reverse }: { amount: string; reverse?: boolean }) {
  const marker = useRef<HTMLElement>(null)
  const previous = useRef(amount)
  useLayoutEffect(() => {
    if (previous.current === amount) return
    previous.current = amount
    const paint = animateUnlessReduced(
      marker.current!,
      {
        clipPath: [sweep(-4, 0), through, through, sweep(100, 104)],
        opacity: [0, 1, 1, 0],
        offset: [0, 0.42, 0.55, 1],
      },
      // Write the total immediately, then mark it as the receipt clears.
      {
        duration: 285,
        delay: 104,
        direction: reverse ? 'reverse' : 'normal',
        easing: 'cubic-bezier(.22,.6,.35,1)',
      },
    )
    return () => paint?.cancel()
  }, [amount, reverse])
  return (
    <span className="ledger-figure">
      {amount}
      <i aria-hidden="true" ref={marker} />
    </span>
  )
}

export function WalletSummary({
  data,
  label,
  to,
  reverse,
}: {
  data: BudgetSummaryDTO
  label: string
  to?: string
  reverse?: boolean
}) {
  const value = formatMoney(data.balance)
  const content = (
    <>
      <PaintedWash />
      <span>{label}</span>
      <strong data-digits={value.length > 13 ? 'long' : value.length > 9 ? 'medium' : 'short'}>
        <LedgerFigure reverse={reverse} amount={value} />
      </strong>
      <WalletDrawing />
    </>
  )
  const income = formatMoney(data.totalIncome)
  const expense = formatMoney(data.totalExpense)
  return (
    <div className="ledger">
      {to ? (
        <PageLink className="wallet-balance" to={to}>
          {content}
        </PageLink>
      ) : (
        <div className="wallet-balance">{content}</div>
      )}
      <dl className="book-totals" data-long={Math.max(income.length, expense.length) > 12}>
        <div>
          <dt>
            <TrendingUp /> Доходы
          </dt>
          <dd>
            <LedgerFigure reverse={reverse} amount={income} />
          </dd>
        </div>
        <div>
          <dt>
            <TrendingDown /> Расходы
          </dt>
          <dd>
            <LedgerFigure reverse={reverse} amount={expense} />
          </dd>
        </div>
      </dl>
    </div>
  )
}
