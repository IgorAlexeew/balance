import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { ChevronDown, Plus } from '@/shared/ui/pen-icons'
import type { TransactionDTO } from '@balance/contracts'
import { useActiveGroup } from '@/entities/family-group'
import { useBudgetSummary, useTransactions } from '@/entities/transaction'
import { AiAnalysisButton } from '@/features/budget-ai-analysis'
import { TransactionDialog } from '@/features/transaction-edit'
import { BudgetCharts } from '@/widgets/budget-charts'
import { TransactionsTable } from '@/widgets/transactions-table'
import { currentMonth } from '@/shared/lib/format'
import { useDialogState } from '@/shared/lib/use-dialog-state'
import { Button } from '@/shared/ui/button'
import { PageHeading } from '@/shared/ui/notebook'
import { BrushLabel } from '@/shared/ui/paper-surface'
import { BudgetRetry, WalletSummary } from '@/shared/ui/wallet'
import { MonthSwitcher } from '@/shared/ui/month-switcher'
import { Skeleton } from '@/shared/ui/skeleton'

function EmptyExpenses({ hasIncome }: { hasIncome: boolean }) {
  return (
    <section className="empty-budget">
      <svg viewBox="0 0 158 111" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path
          fill="#d0edfa"
          filter="url(#brushwash)"
          d="M6 80c18-15 41-17 63-17s63 5 77 17c7 11 1 16-27 21S25 101 7 92Q0 89 6 80Z"
        />
        <g transform="rotate(-8 76 60)" stroke="#124970" strokeWidth="2.7">
          <path fill="#fffdf8" d="M38 81q8-11 9-61Q47 11 57 11l51 2 4 78-14-6-12 8-11-8-12 6-12-8-13 6Z" />
          <path fill="#91d3f0" d="M108 13q10 0 10 14h-14q-.5-14 4-14Z" />
          <path d="m59 28 27 1M58 43l9 .4m12 .4 9 .5M56 57l11 .2m11 .2 8 .1" />
          <path stroke="#ec738f" d="m55 70 30 1" />
        </g>
        <path stroke="#d34264" strokeWidth="3" d="M27 50 12 48M34 36l-9-11m103 3 12-10m-9 22 17-2" />
        <g transform="rotate(32 109 69)" stroke="#124970" strokeWidth="2.6">
          <path fill="#b9eedb" d="M101 84V43q0-9 8-9 8.5 0 8.5 8l-.4 43-8.3 14Z" />
          <path fill="#ffb5c8" d="M101 50V43q0-9 8-9 8.5 0 8.5 8l-.1 8Z" />
          <path fill="#ffe1ce" d="m101 84 8-4 8.1 5-8.3 14Z" />
          <path d="M109 56v22m-3 15 6 .5" />
        </g>
      </svg>
      <h2>{hasIncome ? 'Расходов пока нет' : 'Записей пока нет'}</h2>
      <p>После первого расхода здесь появятся суммы по дням и категориям.</p>
    </section>
  )
}

function useJournalLink(loading: boolean) {
  const { hash } = useLocation()
  const requested = useRef(hash === '#operations')
  useEffect(() => {
    if (!requested.current || loading) return
    // Дожидаемся сброса прокрутки в AppLayout и готовой сводки над журналом.
    const frame = requestAnimationFrame(() => {
      requested.current = false
      const heading = document.getElementById('operations')
      heading?.focus({ preventScroll: true })
      heading?.scrollIntoView()
    })
    return () => cancelAnimationFrame(frame)
  }, [loading])
}

export function BudgetPage() {
  const { groupId, group } = useActiveGroup()
  const [month, setMonth] = useState(currentMonth)
  const dialog = useDialogState<TransactionDTO>()
  const addButton = useRef<HTMLButtonElement>(null)
  const [filter, setFilter] = useState<TransactionDTO['type'] | 'all'>('all')
  const transactionsQuery = useTransactions(month, groupId)
  const budget = useBudgetSummary(month, groupId)
  useJournalLink(budget.isLoading || transactionsQuery.isLoading)
  const summary = budget.data
  const monthKey = (groupId ?? 'personal') + '-' + month

  return (
    <div className="budget-book">
      <div className="budget-heading">
        <PageHeading title="Бюджет" scope={group?.name ?? (groupId ? 'Общий бюджет' : 'Личный бюджет')}>
          <AiAnalysisButton
            key={monthKey}
            month={month}
            groupId={groupId}
            disabled={!summary || summary.totalExpense === 0}
          />
          <Button
            ref={addButton}
            aria-label="Добавить запись"
            size="sm"
            className="gap-1.5"
            onClick={() => dialog.openWith()}
          >
            <Plus className="size-4" />
            <span>
              <span className="entry-verb">Добавить </span>запись
            </span>
          </Button>
        </PageHeading>

        <MonthSwitcher month={month} onChange={setMonth} onToday={() => setMonth(currentMonth())} />
      </div>

      <BudgetRetry
        balance={budget.isError ? budget.refetch : undefined}
        entries={transactionsQuery.isError ? transactionsQuery.refetch : undefined}
      />
      {!budget.isError && (
        <div className="budget-overview">
          <div className="budget-totals">
            {summary ? (
              <>
                <WalletSummary data={summary} label="Баланс за месяц" />
                {summary.totalExpense > 0 && !!transactionsQuery.data?.length && (
                  <a className="journal-skip" href="#operations">
                    <BrushLabel>К операциям</BrushLabel>
                    <ChevronDown />
                  </a>
                )}
              </>
            ) : (
              <Skeleton className="h-40" />
            )}
          </div>
          {summary &&
            (summary.totalExpense > 0 ? (
              <BudgetCharts key={monthKey} summary={summary} />
            ) : (
              <EmptyExpenses hasIncome={summary.totalIncome > 0} />
            ))}
        </div>
      )}
      {!transactionsQuery.isError && (
        <TransactionsTable
          key={monthKey}
          filter={filter}
          onFilterChange={setFilter}
          transactions={transactionsQuery.data ?? []}
          isLoading={transactionsQuery.isLoading}
          showAuthor={groupId !== null}
          onEdit={dialog.openWith}
          onEmpty={() => addButton.current?.focus()}
        />
      )}

      <TransactionDialog
        key={dialog.key}
        open={dialog.open}
        onOpenChange={dialog.setOpen}
        transaction={dialog.target}
        onSaved={(saved) => {
          setMonth(saved.date.slice(0, 7))
          if (filter !== saved.type) setFilter('all')
        }}
      />
    </div>
  )
}
