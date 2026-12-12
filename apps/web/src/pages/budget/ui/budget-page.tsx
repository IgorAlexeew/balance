import { useState } from 'react'
import { Plus } from '@/shared/ui/pen-icons'
import type { TransactionDTO } from '@balance/contracts'
import { useActiveGroup } from '@/entities/family-group'
import { useBudgetSummary, useTransactions } from '@/entities/transaction'
import { AiAnalysisButton } from '@/features/budget-ai-analysis'
import { TransactionDialog } from '@/features/transaction-edit'
import { BudgetCharts } from '@/widgets/budget-charts'
import { TransactionsTable } from '@/widgets/transactions-table'
import { currentMonth, monthTitle, shiftMonth } from '@/shared/lib/format'
import { useDialogState } from '@/shared/lib/use-dialog-state'
import { Button } from '@/shared/ui/button'
import { PageHeading } from '@/shared/ui/notebook'
import { WalletSummary } from '@/shared/ui/wallet'
import { MonthSwitcher } from '@/shared/ui/month-switcher'
import { Skeleton } from '@/shared/ui/skeleton'

export function BudgetPage() {
  const { groupId, group } = useActiveGroup()
  const [month, setMonth] = useState(currentMonth)
  const dialog = useDialogState<TransactionDTO>()
  const transactionsQuery = useTransactions(month, groupId)
  const budget = useBudgetSummary(month, groupId)
  const summary = budget.data

  return (
    <div className="budget-book">
      <PageHeading title="Бюджет" scope={group?.name ?? 'Личный бюджет'}>
        <AiAnalysisButton month={month} groupId={groupId} disabled={!summary || summary.totalExpense === 0} />
        <Button size="sm" className="gap-1.5" onClick={() => dialog.openWith()}>
          <Plus className="size-4" />
          Добавить запись
        </Button>
      </PageHeading>

      <MonthSwitcher
        label={monthTitle(month)}
        onPrev={() => setMonth((m) => shiftMonth(m, -1))}
        onNext={() => setMonth((m) => shiftMonth(m, 1))}
        onToday={() => setMonth(currentMonth())}
      />

      <div className="budget-overview">
        <div className="budget-totals">
          {budget.isError ? (
            <Button variant="outline" onClick={() => void budget.refetch()}>
              Повторить загрузку баланса
            </Button>
          ) : summary ? (
            <WalletSummary data={summary} label="Баланс за месяц" />
          ) : (
            <Skeleton className="h-40" />
          )}
        </div>
        {summary && summary.totalExpense > 0 && <BudgetCharts key={month} summary={summary} />}
      </div>
      {transactionsQuery.isError ? (
        <Button variant="outline" onClick={() => void transactionsQuery.refetch()}>
          Повторить загрузку операций
        </Button>
      ) : (
        <TransactionsTable
          transactions={transactionsQuery.data ?? []}
          isLoading={transactionsQuery.isLoading}
          showAuthor={groupId !== null}
          onCreate={() => dialog.openWith()}
          onEdit={dialog.openWith}
        />
      )}

      <TransactionDialog
        key={dialog.key}
        open={dialog.open}
        onOpenChange={dialog.setOpen}
        transaction={dialog.target}
      />
    </div>
  )
}
