import { dialogTriggerProps } from '@/shared/lib/use-dialog-state'
import { memo, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import type { TransactionDTO } from '@balance/contracts'
import { CategoryIcon } from '@/entities/transaction'
import { DeleteTransactionButton, useDeleteTransaction } from '@/features/transaction-delete'
import { brushDashes, brushFrame, brushOffset, type Stroke } from '@/shared/lib/brush'
import { fmtDayMonth, formatMoney } from '@/shared/lib/format'
import { animateUnlessReduced } from '@/shared/lib/motion'
import { Skeleton } from '@/shared/ui/skeleton'
import { Pencil } from '@/shared/ui/pen-icons'
import { PaperSurface } from '@/shared/ui/paper-surface'

const labels = { all: 'Все', income: 'Доходы', expense: 'Расходы' } as const
type Filter = keyof typeof labels

/** Новый виток догоняет ещё не стёртый хвост при быстром переключении. */
function FilterLoop({ selected }: { selected: boolean }) {
  const shape = useRef<SVGPathElement>(null)
  const wet = useRef<Stroke[]>(selected ? [[0, 1]] : [])
  useLayoutEffect(() => {
    const line = shape.current!
    const before = wet.current
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const start = performance.now()
    const duration = selected ? 240 : 170
    let frame = 0
    function draw(now: number) {
      const t = reduced.matches ? 1 : (now - start) / duration
      wet.current = brushFrame(before, selected, t)
      line.style.strokeDasharray = brushDashes(wet.current)
      if (t < 1) frame = requestAnimationFrame(draw)
    }
    const settled = selected
      ? before.length === 1 && before[0]?.[0] === 0 && before[0][1] === 1
      : !before.length
    draw(settled ? start + duration : start)
    return () => cancelAnimationFrame(frame)
  }, [selected])
  return (
    <svg className="filter-loop" aria-hidden="true" viewBox="0 0 100 44" preserveAspectRatio="none">
      <path
        ref={shape}
        strokeDashoffset={brushOffset}
        vectorEffect="non-scaling-stroke"
        pathLength="1"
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
      <button type="button" {...dialogTriggerProps} className="edit-entry" onClick={() => onEdit(t)}>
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
          <svg aria-hidden="true" viewBox="0 0 108 11" preserveAspectRatio="none">
            <path pathLength="1" d="M3 7Q48 2 105 3 72 3 45 8" />
          </svg>
        </strong>
        <span className="entry-pencil" aria-hidden="true">
          <Pencil />
          <svg viewBox="0 0 24 6">
            <path pathLength="1" d="M2 4Q11 2.3 22 3" />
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
  useLineSizes(table, transactions)
  const previous = useRef(isLoading ? undefined : transactions)
  const [erasing, setErasing] = useState<{ entry: TransactionDTO; index: number }>()
  // На время штриха удалённая строка остаётся на листе без фокуса и действий.
  const leaving = erasing && !transactions.some((t) => t.id === erasing.entry.id)
  const rows = leaving
    ? [...transactions.slice(0, erasing.index), erasing.entry, ...transactions.slice(erasing.index)]
    : transactions
  const days = groupByDay(rows)
  const missing = (['income', 'expense'] as const).find(
    (type) => !rows.some((entry) => entry.id !== erasing?.entry.id && entry.type === type),
  )
  const isVisible = (entry: TransactionDTO) =>
    entry.id !== erasing?.entry.id && (filter === 'all' || filter === entry.type)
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
    if (value === filter || !table.current) return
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
              onClick={() => selectFilter(type)}
            >
              <PaperSurface seed={type} />
              <FilterLoop selected={type === filter} />
              {labels[type]}
            </button>
          ))}
        </div>
      </header>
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
              <h3>
                <time dateTime={date}>{fmtDayMonth(date)}</time>
              </h3>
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
