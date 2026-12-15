import { drawOnView } from '@/shared/lib/motion'
import { PaperEdges } from '@/shared/ui/paper-edge'
import { Disclosure } from '@/shared/ui/disclosure'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { PageLink } from '@/shared/ui/page-link'
import type { TransactionDTO } from '@balance/contracts'
import { CategoryIcon, useBudgetSummary, useTransactions } from '@/entities/transaction'
import { TransactionDialog } from '@/features/transaction-edit'
import { routes } from '@/shared/config'
import { currentMonth, formatMoney, relativeDay } from '@/shared/lib/format'
import { dialogTriggerProps, useDialogState } from '@/shared/lib/use-dialog-state'
import { Button } from '@/shared/ui/button'
import { BrushLabel, PaperSurface } from '@/shared/ui/paper-surface'
import { ArrowRight, ChevronDown, Plus } from '@/shared/ui/pen-icons'
import { Skeleton } from '@/shared/ui/skeleton'
import { BudgetRetry, WalletSummary } from '@/shared/ui/wallet'

export function MonthBudget({ groupId }: { groupId: string | null }) {
  const month = currentMonth()
  const summary = useBudgetSummary(month, groupId)
  const tx = useTransactions(month, groupId)
  const dialog = useDialogState<TransactionDTO>()
  const data = summary.data
  return (
    <section ref={drawOnView} className="paper money" aria-label="Бюджет на месяц">
      <PaperEdges page="money" />
      <div className="money-heading">
        <h2>
          <PageLink to={routes.budget}>
            <BrushLabel>Бюджет</BrushLabel>
            <ArrowRight />
          </PageLink>
        </h2>
        <Button
          {...dialogTriggerProps}
          size="sm"
          onClick={() => dialog.openWith()}
          aria-label="Добавить запись"
        >
          <Plus /> Запись
        </Button>
      </div>
      <BudgetRetry
        balance={summary.isError ? summary.refetch : undefined}
        entries={tx.isError ? tx.refetch : undefined}
      />
      {!summary.isError &&
        (data ? (
          <WalletSummary
            data={data}
            label={'Баланс за ' + format(new Date(), 'LLLL', { locale: ru })}
            to={routes.budget}
          />
        ) : (
          <Skeleton className="h-40" />
        ))}
      {!tx.isError &&
        (tx.isLoading ? (
          <Skeleton className="h-10" />
        ) : tx.data?.length ? (
          <Disclosure>
            <summary>
              <BrushLabel>Последние операции</BrushLabel>
              <ChevronDown />
            </summary>
            <div>
              {tx.data.slice(0, 6).map((t) => (
                <button
                  type="button"
                  {...dialogTriggerProps}
                  className="tx-line"
                  key={t.id}
                  data-type={t.type}
                  onClick={() => dialog.openWith(t)}
                >
                  <PaperSurface seed={t.id} />
                  <CategoryIcon category={t.category} />
                  <span>
                    <span className="sr-only">Изменить запись {t.description && t.category} </span>
                    {t.description || t.category}
                    <small>{[relativeDay(t.date), groupId && t.userName].filter(Boolean).join(' · ')}</small>
                  </span>
                  <b>
                    {t.type === 'income' ? '+' : '−'}
                    {formatMoney(t.amount)}
                  </b>
                </button>
              ))}
              <PageLink className="tx-all" to={routes.budget + '#operations'}>
                <BrushLabel>Все операции</BrushLabel>
                <ArrowRight />
              </PageLink>
            </div>
          </Disclosure>
        ) : (
          <p className="money-empty">В этом месяце ещё нет записей</p>
        ))}
      <TransactionDialog
        key={dialog.key}
        open={dialog.open}
        onOpenChange={dialog.setOpen}
        transaction={dialog.target}
      />
    </section>
  )
}
