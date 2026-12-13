import { Link } from 'react-router'
import type { BudgetSummaryDTO } from '@balance/contracts'
import { formatMoney } from '@/shared/lib/format'
import { Button } from './button'
import { RotateCcw, TrendingDown, TrendingUp } from './pen-icons'
import { PaintedWash } from './paper-ink'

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

export function WalletSummary({ data, label, to }: { data: BudgetSummaryDTO; label: string; to?: string }) {
  const value = formatMoney(data.balance)
  const content = (
    <>
      <PaintedWash />
      <span>{label}</span>
      <strong data-digits={value.length > 13 ? 'long' : value.length > 9 ? 'medium' : 'short'}>
        {value}
      </strong>
      <img className="pocket-art" src="/notebook/wallet.webp" width="624" height="624" alt="" />
    </>
  )
  const income = formatMoney(data.totalIncome)
  const expense = formatMoney(data.totalExpense)
  return (
    <div className="ledger">
      {to ? (
        <Link className="wallet-balance" to={to}>
          {content}
        </Link>
      ) : (
        <div className="wallet-balance">{content}</div>
      )}
      <dl className="book-totals" data-long={Math.max(income.length, expense.length) > 12}>
        <div>
          <dt>
            <TrendingUp /> Доходы
          </dt>
          <dd>{income}</dd>
        </div>
        <div>
          <dt>
            <TrendingDown /> Расходы
          </dt>
          <dd>{expense}</dd>
        </div>
      </dl>
    </div>
  )
}
