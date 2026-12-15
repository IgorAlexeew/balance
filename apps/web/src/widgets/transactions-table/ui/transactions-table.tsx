import { dialogTriggerProps } from '@/shared/lib/use-dialog-state'
import { memo, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import type { TransactionDTO } from '@balance/contracts'
import { CategoryIcon } from '@/entities/transaction'
import { DeleteTransactionButton, useDeleteTransaction } from '@/features/transaction-delete'
import { usePenStroke } from '@/shared/ui/use-pen-stroke'
import { fmtDayMonth, formatMoney, todayLocalDate, WEEKDAY_FULL, WEEKDAY_SHORT } from '@/shared/lib/format'
import { animateUnlessReduced } from '@/shared/lib/motion'
import { Skeleton } from '@/shared/ui/skeleton'
import { Pencil, X } from '@/shared/ui/pen-icons'
import { PenTrace } from '@/shared/ui/pen-trace'
import { PaperSurface } from '@/shared/ui/paper-surface'

const labels = { all: 'Все', income: 'Доходы', expense: 'Расходы' } as const
type Filter = keyof typeof labels

/** Новый виток догоняет ещё не стёртый хвост при быстром переключении. */
function FilterLoop({ selected }: { selected: boolean }) {
  const stroke = usePenStroke(selected)
  return (
    <svg className="filter-loop" aria-hidden="true" viewBox="0 0 100 44" preserveAspectRatio="none">
      <path
        {...stroke}
        vectorEffect="non-scaling-stroke"
        d="M75 5 C41 -2 0 5 3 24 S51 46 78 39 Q101 34 97 20 C93 4 66 2 45 4"
      />
    </svg>
  )
}

function groupByDay(entries: TransactionDTO[]) {
  const groups = new Map<string, TransactionDTO[]>()
  for (const entry of entries) {
    const list = groups.get(entry.date)
    if (list) list.push(entry)
    else groups.set(entry.date, [entry])
  }
  return groups
}

function DayLabel({ date, today }: { date: string; today: boolean }) {
  const index = (new Date(date + 'T12:00:00').getDay() + 6) % 7
  const label = fmtDayMonth(date)
  const [day, month] = label.split(' ')
  return (
    <h3>
      <time
        dateTime={date}
        aria-label={label + ', ' + WEEKDAY_FULL[index]}
        data-weekend={index >= 5}
        aria-current={today ? 'date' : undefined}
      >
        <b>
          {day}
          {today && (
            <svg aria-hidden="true" viewBox="0 0 54 46">
              <path d="M41 6C27 -1 4 5 3 22S24 46 40 39Q53 34 50 21 47 5 24 4" />
            </svg>
          )}
        </b>{' '}
        <span>
          <span>{month}</span>{' '}
          <small>
            <span>{WEEKDAY_FULL[index]}</span>
            <span>{WEEKDAY_SHORT[index]}</span>
          </small>
        </span>
      </time>
    </h3>
  )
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
  const amount = formatMoney(t.amount)
  return (
    <>
      <button type="button" {...dialogTriggerProps} className="edit-entry" onClick={() => onEdit(t)}>
        <PaperSurface seed={t.id} />
        <CategoryIcon category={t.category} />
        <span className="entry-copy">
          <span className="sr-only">Изменить запись </span>
          <b>{t.category}</b>
          {(t.description || (showAuthor && t.userName)) && (
            <small>{[showAuthor && t.userName, t.description].filter(Boolean).join(' · ')}</small>
          )}
        </span>
        <strong data-long={amount.length > 12}>
          {t.type === 'income' ? '+' : '−'}
          {amount}
          <svg aria-hidden="true" viewBox="0 0 108 11" preserveAspectRatio="none">
            <path pathLength="1" d="M3 7Q48 2 105 3 72 3 45 8" />
          </svg>
        </strong>
        <span className="entry-pencil" aria-hidden="true">
          <Pencil />
          <svg viewBox="0 0 24 6">
            <PenTrace d="M2 4Q11 2.3 22 3" />
          </svg>
        </span>
      </button>
      <DeleteTransactionButton transaction={t} onRequest={onDelete} disabled={deleting} />
    </>
  )
})

/** Keep each offscreen line's exact height, even for wrapped notes and collapsed filters. */
function useLineSizes(table: RefObject<HTMLElement | null>, transactions: TransactionDTO[]) {
  useEffect(() => {
    const sheet = table.current
    if (!sheet || !CSS.supports('content-visibility', 'auto') || sheet.offsetHeight < innerHeight * 2) return
    const lines = Array.from(sheet.querySelectorAll<HTMLElement>('.journal-line'))
    let width = 0
    function reset() {
      for (const line of lines) {
        line.style.removeProperty('content-visibility')
        line.style.removeProperty('contain-intrinsic-block-size')
      }
    }
    function measure() {
      reset()
      // The grid track can be at zero during a fold, the button keeps its full height.
      const heights = lines.map((line) => line.firstElementChild!.getBoundingClientRect().height)
      lines.forEach((line, i) => {
        line.style.setProperty('contain-intrinsic-block-size', heights[i] + 'px')
        line.style.contentVisibility = 'auto'
      })
    }
    const observer = new ResizeObserver(([entry]) => {
      if (!entry || entry.contentRect.width === width) return
      width = entry.contentRect.width
      measure()
    })
    // The full-width heading follows the journal width. Observing the entire
    // sheet makes our own row height corrections retrigger the observer.
    observer.observe(sheet.querySelector('header')!)
    document.fonts.addEventListener('loadingdone', measure)
    return () => {
      observer.disconnect()
      document.fonts.removeEventListener('loadingdone', measure)
      reset()
    }
  }, [table, transactions])
}

export function TransactionsTable({
  transactions,
  isLoading,
  showAuthor,
  filter,
  category,
  onFilterChange,
  onEdit,
  onEmpty,
}: {
  transactions: TransactionDTO[]
  isLoading: boolean
  showAuthor: boolean
  filter: Filter
  category?: string
  onFilterChange: (value: Filter) => void
  onEdit: (t: TransactionDTO) => void
  onEmpty: () => void
}) {
  const table = useRef<HTMLElement>(null)
  useLineSizes(table, transactions)
  const previous = useRef(isLoading ? undefined : transactions)
  const [erasing, setErasing] = useState<{ entry: TransactionDTO; index: number }>()
  // На время штриха удалённая строка остаётся на листе без фокуса и действий.
  const leaving = erasing && !transactions.some((t) => t.id === erasing.entry.id)
  const rows = leaving
    ? [...transactions.slice(0, erasing.index), erasing.entry, ...transactions.slice(erasing.index)]
    : transactions
  const today = todayLocalDate()
  const days = groupByDay(rows)
  const missing = (['income', 'expense'] as const).find(
    (type) => !rows.some((entry) => entry.id !== erasing?.entry.id && entry.type === type),
  )
  const isVisible = (entry: TransactionDTO) =>
    entry.id !== erasing?.entry.id &&
    (filter === 'all' || filter === entry.type) &&
    (!category || entry.category === category)
  useEffect(() => {
    if (!leaving) return
    const id = setTimeout(() => setErasing(undefined), 448)
    return () => clearTimeout(id)
  }, [leaving, erasing])

  useLayoutEffect(() => {
    const before = previous.current
    previous.current = isLoading ? undefined : transactions
    if (!before || before === transactions || isLoading) return
    const old = new Map(before.map((t) => [t.id, t]))
    const posted = transactions.find((t) => {
      const was = old.get(t.id)
      return (
        !was ||
        was.amount !== t.amount ||
        was.category !== t.category ||
        was.date !== t.date ||
        was.description !== t.description ||
        was.type !== t.type
      )
    })
    if (!posted) return
    const line = table.current?.querySelector(`li[data-entry="${CSS.escape(posted.id)}"] strong path`)
    if (!line) return
    const ink = animateUnlessReduced(
      line,
      {
        strokeDashoffset: ['1', '0', '0', '-1'],
        opacity: [0, 1, 1, 0],
        offset: [0, 0.4, 0.58, 1],
      },
      { duration: 300, delay: 95, easing: 'ease-in-out' },
    )
    return () => ink?.cancel()
  }, [transactions, isLoading])

  function selectFilter(value: Filter) {
    if ((value === filter && !category) || !table.current) return
    // Сворачиваем записи под рукой, не давая браузеру прокрутить фильтр к низу окна.
    const box = table.current.getBoundingClientRect()
    const foot = document.documentElement.scrollHeight - scrollY - box.bottom
    const visible = Math.min(box.height, Math.max(0, innerHeight - box.top - foot))
    table.current.style.minHeight = `min(${visible}px, 100svh)`
    onFilterChange(value)
  }

  function focusAfterRemoval(entry: TransactionDTO) {
    if (!table.current) return
    const buttons = table.current.querySelectorAll<HTMLButtonElement>(
      '.entry-fold:not([inert]) li:not([inert]) .edit-entry',
    )
    const index = [...days.values()]
      .flat()
      .filter(isVisible)
      .findIndex((t) => t.id === entry.id)
    if (index < 0) return
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && transactions.length > 1)
      setErasing({ entry, index: transactions.findIndex((t) => t.id === entry.id) })
    const next = buttons[index + 1] ?? buttons[index - 1]
    if (next) next.focus()
    else if (transactions.length === 1) onEmpty()
    else if (category) {
      table.current.querySelector<HTMLButtonElement>('[role=group] button')?.focus()
      onFilterChange('all')
    } else table.current.querySelector<HTMLButtonElement>('button[aria-pressed=true]')?.focus()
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
              data-type={type}
              aria-pressed={filter === type}
              onClick={() => selectFilter(type)}
            >
              <PaperSurface seed={type} />
              <FilterLoop selected={type === filter} />
              {labels[type]}
            </button>
          ))}
        </div>
      </header>
      {category && (
        <button
          className="category-reset"
          type="button"
          aria-label={'Снять фильтр «' + category + '»'}
          onClick={() => {
            table.current?.querySelector<HTMLButtonElement>('[role=group] button')?.focus()
            selectFilter('all')
          }}
        >
          <PaperSurface seed={category} />
          <CategoryIcon category={category} /> {category} <X />
        </button>
      )}
      {missing && (
        <div className="entry-fold" inert={filter !== missing}>
          <p role="status">{missing === 'income' ? 'Доходов' : 'Расходов'} за этот месяц нет</p>
        </div>
      )}
      {[...days].map(([date, entries]) => {
        const expanded = entries.some(isVisible)
        return (
          <section
            key={date}
            className="entry-fold"
            aria-label={fmtDayMonth(date)}
            data-erasing={erasing?.entry.date === date || undefined}
            inert={!expanded}
          >
            <div className="entry-day">
              <DayLabel date={date} today={date === today} />
              <ul>
                {entries.map((t) => (
                  <li
                    key={t.id}
                    data-type={t.type}
                    data-entry={t.id}
                    data-erasing={erasing?.entry.id === t.id || undefined}
                    inert={expanded && !isVisible(t)}
                  >
                    <div className="journal-line">
                      <JournalEntry
                        entry={t}
                        showAuthor={showAuthor}
                        onEdit={onEdit}
                        onDelete={remove.request}
                        deleting={remove.pendingId === t.id}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )
      })}
      {remove.confirmation}
    </section>
  )
}
