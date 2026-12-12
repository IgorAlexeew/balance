import type { TransactionDTO } from '@balance/contracts'
import { CategoryIcon } from '@/entities/transaction'
import { DeleteTransactionButton } from '@/features/transaction-delete'
import { fmtDayMonth, formatMoney } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { EmptyState } from '@/shared/ui/empty-state'
import { Pencil, Plus, Wallet } from '@/shared/ui/pen-icons'
import { PaperSurface } from '@/shared/ui/paper-surface'
import { Sparks } from '@/shared/ui/notebook'

export function TransactionsTable({
  transactions,
  isLoading,
  showAuthor,
  onCreate,
  onEdit,
}: {
  transactions: TransactionDTO[]
  isLoading: boolean
  showAuthor: boolean
  onCreate: () => void
  onEdit: (t: TransactionDTO) => void
}) {
  return (
    <section className="entries">
      <h2>
        Операции за месяц <Sparks />
      </h2>
      {isLoading ? (
        <Skeleton className="h-24" />
      ) : !transactions.length ? (
        <EmptyState
          icon={Wallet}
          title="За этот месяц записей пока нет"
          action={
            <Button onClick={onCreate}>
              <Plus />
              Добавить запись
            </Button>
          }
        />
      ) : (
        <ul>
          {transactions.map((t) => (
            <li key={t.id} data-type={t.type}>
              <button
                type="button"
                onClick={() => onEdit(t)}
                aria-label={'Изменить запись «' + t.category + '», ' + formatMoney(t.amount)}
              >
                <PaperSurface seed={t.id} />
                <CategoryIcon category={t.category} />
                <span>
                  <b>{t.category}</b>
                  <small>
                    {[fmtDayMonth(t.date), showAuthor ? t.userName : null, t.description]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </span>
                <strong>
                  {t.type === 'income' ? '+' : '−'}
                  {formatMoney(t.amount)}
                </strong>
                <Pencil />
              </button>
              <DeleteTransactionButton transaction={t} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
