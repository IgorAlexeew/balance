import { memo, useRef } from 'react'
import type { TransactionDTO } from '@balance/contracts'
import { CategoryIcon } from '@/entities/transaction'
import { DeleteTransactionButton, useDeleteTransaction } from '@/features/transaction-delete'
import { fmtDayMonth, formatMoney } from '@/shared/lib/format'
import { Skeleton } from '@/shared/ui/skeleton'
import { Pencil } from '@/shared/ui/pen-icons'
import { PaperSurface } from '@/shared/ui/paper-surface'

const labels = { all: 'Все', income: 'Доходы', expense: 'Расходы' } as const
type Filter = keyof typeof labels

function groupByDay(entries: TransactionDTO[]) {
  const groups = new Map<string, TransactionDTO[]>()
  for (const entry of entries) {
    const list = groups.get(entry.date)
    if (list) list.push(entry)
    else groups.set(entry.date, [entry])
  }
  return groups
}

/** Filtering changes the visible dates and rows, keeping the drawings and actions intact. */
const JournalEntry = memo(function JournalEntry({
  entry: t,
  showAuthor,
  onEdit,
  onDelete,
  deleting,
}: {
  entry: TransactionDTO
  showAuthor: boolean
  onEdit: (t: TransactionDTO) => void
  onDelete: (t: TransactionDTO) => void
  deleting: boolean
}) {
  return (
    <>
      <button type="button" className="edit-entry" onClick={() => onEdit(t)}>
        <PaperSurface seed={t.id} />
        <CategoryIcon category={t.category} />
        <span>
          <span className="sr-only">Изменить запись </span>
          <b>{t.category}</b>
          {(t.description || (showAuthor && t.userName)) && (
            <small>{[showAuthor && t.userName, t.description].filter(Boolean).join(' · ')}</small>
          )}
        </span>
        <strong>
          {t.type === 'income' ? '+' : '−'}
          {formatMoney(t.amount)}
        </strong>
        <Pencil />
      </button>
      <DeleteTransactionButton transaction={t} onRequest={onDelete} disabled={deleting} />
    </>
  )
})

export function TransactionsTable({
  transactions,
  isLoading,
  showAuthor,
  filter,
  onFilterChange,
  onEdit,
  onEmpty,
}: {
  transactions: TransactionDTO[]
  isLoading: boolean
  showAuthor: boolean
  filter: Filter
  onFilterChange: (value: Filter) => void
  onEdit: (t: TransactionDTO) => void
  onEmpty: () => void
}) {
  const table = useRef<HTMLElement>(null)
  const days = groupByDay(transactions)
  const isVisible = (entry: TransactionDTO) => filter === 'all' || filter === entry.type

  function focusAfterRemoval(entry: TransactionDTO) {
    if (!table.current) return
    const buttons = table.current.querySelectorAll<HTMLButtonElement>('li:not([hidden]) .edit-entry')
    const index = [...days.values()]
      .flat()
      .filter(isVisible)
      .findIndex((t) => t.id === entry.id)
    if (index < 0) return
    const next = buttons[index + 1] ?? buttons[index - 1]
    if (next) next.focus()
    else if (transactions.length === 1) onEmpty()
    else table.current.querySelector<HTMLButtonElement>('button[aria-pressed=true]')?.focus()
  }

  const remove = useDeleteTransaction(focusAfterRemoval)
  if (isLoading) return <Skeleton className="h-24" />
  if (!transactions.length) return null

  return (
    <section ref={table} className="entries" aria-label="Операции за месяц">
      <header>
        <h2 id="operations" tabIndex={-1}>
          Операции за месяц
        </h2>
        <div role="group" aria-label="Показать операции">
          {(['all', 'income', 'expense'] as const).map((type) => (
            <button
              type="button"
              key={type}
              aria-pressed={filter === type}
              onClick={() => onFilterChange(type)}
            >
              <PaperSurface seed={type} />
              {labels[type]}
            </button>
          ))}
        </div>
      </header>
      {!transactions.some(isVisible) && (
        <p role="status">{filter === 'income' ? 'Доходов' : 'Расходов'} за этот месяц нет</p>
      )}
      {[...days].map(([date, entries]) => (
        <section
          key={date}
          className="entry-day"
          aria-label={fmtDayMonth(date)}
          hidden={!entries.some(isVisible)}
        >
          <h3>
            <time dateTime={date}>{fmtDayMonth(date)}</time>
          </h3>
          <ul>
            {entries.map((t) => (
              <li key={t.id} data-type={t.type} hidden={!isVisible(t)}>
                <JournalEntry
                  entry={t}
                  showAuthor={showAuthor}
                  onEdit={onEdit}
                  onDelete={remove.request}
                  deleting={remove.pendingId === t.id}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {remove.confirmation}
    </section>
  )
}
