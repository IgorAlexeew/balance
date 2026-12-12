import type { BudgetSummaryDTO } from '@balance/contracts'
import { formatMoney } from '@/shared/lib/format'
import { Pocket } from './pocket'
import { PaintedWash } from './paper-ink'
import { PaperSurface } from './paper-surface'
import { Link } from 'react-router'
export function WalletSummary({ data, label, to }: { data: BudgetSummaryDTO; label: string; to?: string }) {
  const value = formatMoney(data.balance)
  const content = (
    <>
      <PaintedWash />
      <div>
        <span>{label}</span>
        <strong data-digits={value.length > 12 ? 'long' : value.length > 9 ? 'medium' : 'short'}>
          {value}
        </strong>
      </div>
      <Pocket />
    </>
  )
  return (
    <div className="ledger">
      {to ? (
        <Link className="wallet-balance" to={to}>
          {content}
        </Link>
      ) : (
        <div className="wallet-balance">{content}</div>
      )}
      <div className="book-totals">
        {(
          [
            ['income', 'Доходы', data.totalIncome],
            ['expense', 'Расходы', data.totalExpense],
          ] as const
        ).map(([id, title, amount]) => (
          <div key={id}>
            <PaperSurface seed={id} hover={false} />
            <span>{title}</span>
            <strong>{formatMoney(amount)}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}
