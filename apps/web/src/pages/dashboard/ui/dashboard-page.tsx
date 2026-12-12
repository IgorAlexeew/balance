import { Pocket } from './pocket'
import { PaintedWash } from '@/shared/ui/paper-ink'
import { PaperSurface, BrushLabel } from '@/shared/ui/paper-surface'
import { useState } from 'react'
import { addDays, endOfDay, isSameDay, format, startOfDay, startOfWeek } from 'date-fns'
import { ru } from 'date-fns/locale'
import { Plus, CalendarDays, Clock3, AlarmClock, Check, ChevronRight } from '@/shared/ui/pen-icons'
import { Link } from 'react-router'
import type { TaskDTO, TransactionDTO } from '@balance/contracts'
import { useEvents } from '@/entities/event'
import { useActiveGroup } from '@/entities/family-group'
import { isOverdueTask, useTasks } from '@/entities/task'
import { useBudgetSummary, useTransactions } from '@/entities/transaction'
import { TaskDialog } from '@/features/task-edit'
import { TransactionDialog } from '@/features/transaction-edit'
import { NotebookList } from '@/widgets/task-list'
import { routes } from '@/shared/config'
import { currentMonth, fmtTime, formatMoney, relativeDay, WEEKDAY_SHORT } from '@/shared/lib/format'
import { useDialogState } from '@/shared/lib/use-dialog-state'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { Characters, Sparks } from '@/shared/ui/notebook'

function Diary({ groupId }: { groupId: string | null }) {
  const [selected, selectDay] = useState<Date | null>(null)
  const now = new Date()
  const day = selected ?? now
  const monday = startOfWeek(now, { weekStartsOn: 1 })
  const events = useEvents(monday, endOfDay(addDays(now, 13)), groupId)
  const entries = events.data ?? []
  const onDay = (d: Date) =>
    entries.filter((e) => new Date(e.start) <= endOfDay(d) && new Date(e.end) > startOfDay(d))
  const list = selected ? onDay(day) : entries.filter((e) => new Date(e.end) > startOfDay(now)).slice(0, 3)
  return (
    <section className="paper diary">
      <div className="aside-title">
        <h2>
          {format(day, 'd MMMM', { locale: ru })} <Sparks />
        </h2>
        <Link to={routes.calendar} aria-label="Открыть календарь">
          <CalendarDays />
        </Link>
      </div>
      <div className="week">
        {WEEKDAY_SHORT.map((label, i) => {
          const date = addDays(monday, i)
          return (
            <button
              type="button"
              key={label}
              onClick={() => selectDay(selected && isSameDay(selected, date) ? null : date)}
              aria-pressed={isSameDay(date, day)}
              aria-label={format(date, 'EEEE, d MMMM', { locale: ru })}
              data-event={!!onDay(date).length}
            >
              {label}
              <strong>{date.getDate()}</strong>
            </button>
          )
        })}
      </div>
      <div className="diary-label">
        {selected ? 'События дня' : 'Ближайшие события'}
        {selected && <button onClick={() => selectDay(null)}>Показать все</button>}
      </div>
      {events.isLoading ? (
        <Skeleton className="h-14" />
      ) : events.isError ? (
        <button onClick={() => void events.refetch()}>Повторить загрузку</button>
      ) : list.length ? (
        list.map((e) => (
          <Link className="event-line" to={routes.calendar} key={e.id}>
            <span>
              <b>{e.title}</b>
              <small>
                {relativeDay(e.start)}
                {groupId && e.userName ? ' · ' + e.userName : ''}
              </small>
            </span>
            <span>{e.allDay ? 'Весь день' : fmtTime(e.start)}</span>
          </Link>
        ))
      ) : (
        <p className="quiet">Событий пока нет</p>
      )}
    </section>
  )
}

function MonthBudget({ groupId }: { groupId: string | null }) {
  const month = currentMonth()
  const summary = useBudgetSummary(month, groupId)
  const tx = useTransactions(month, groupId)
  const dialog = useDialogState<TransactionDTO>()
  const data = summary.data
  return (
    <section className="paper money">
      <div className="aside-title">
        <h2>
          <Link to={routes.budget}>
            <BrushLabel>Бюджет</BrushLabel>
            <Sparks />
          </Link>
        </h2>
        <button onClick={() => dialog.openWith()} aria-label="Добавить операцию">
          <PaperSurface seed="add-operation" />
          <Plus />
        </button>
      </div>
      {summary.isError ? (
        <button onClick={() => void summary.refetch()}>Повторить загрузку</button>
      ) : data ? (
        <div className="ledger">
          <Link to={routes.budget} className="wallet-balance">
            <PaintedWash />
            <div>
              <span>Баланс за {format(new Date(), 'LLLL', { locale: ru })}</span>
              <strong
                data-digits={
                  formatMoney(data.balance).length > 12
                    ? 'long'
                    : formatMoney(data.balance).length > 9
                      ? 'medium'
                      : 'short'
                }
              >
                {formatMoney(data.balance)}
              </strong>
            </div>
            <Pocket />
          </Link>
          <div className="book-totals">
            <div>
              <PaperSurface seed="income" hover={false} />
              <span>Доходы</span>
              <strong>{formatMoney(data.totalIncome)}</strong>
            </div>
            <div>
              <PaperSurface seed="expenses" hover={false} />
              <span>Расходы</span>
              <strong>{formatMoney(data.totalExpense)}</strong>
            </div>
          </div>
        </div>
      ) : (
        <Skeleton className="h-24" />
      )}
      {!!tx.data?.length && (
        <details>
          <summary>
            <BrushLabel>Последние операции</BrushLabel>
          </summary>
          {tx.data.slice(0, 6).map((t) => (
            <button className="tx-line" key={t.id} onClick={() => dialog.openWith(t)}>
              <span>{t.description ?? t.category}</span>
              <b>
                {t.type === 'income' ? '+' : '−'}
                {formatMoney(t.amount)}
              </b>
            </button>
          ))}
        </details>
      )}
      <TransactionDialog
        key={dialog.key}
        open={dialog.open}
        onOpenChange={dialog.setOpen}
        transaction={dialog.target}
      />
    </section>
  )
}

export function DashboardPage() {
  const { groupId } = useActiveGroup()
  const now = new Date()
  const dialog = useDialogState<TaskDTO>()
  const query = useTasks('all', groupId)
  const tasks = query.data ?? []
  const pending = tasks.filter((t) => t.status === 'todo')
  const today = pending.filter((t) => t.deadline && isSameDay(t.deadline, now))
  const untimed = pending.filter((t) => !t.deadline)
  const late = pending.filter((t) => isOverdueTask(t) && !isSameDay(t.deadline!, now))
  const running = pending.filter((t) => t.steps.some((s) => s.startedAt || (!s.done && s.elapsedMs)))
  const [showAll, setShowAll] = useState(false)
  const agenda = [...new Set([...running, ...today, ...untimed])]
  const visible = showAll ? agenda : agenda.slice(0, Math.max(3, running.length))
  const completed = tasks.filter((t) => t.completedAt && isSameDay(t.completedAt, now))
  return (
    <>
      <section className="paper today">
        <div className="today-head">
          <Characters />
          <h1>Сегодня</h1>
        </div>
        <div className="today-actions">
          <Link className="ink-link" to={routes.tasks}>
            <Clock3 />
            Все задачи
            <ChevronRight />
          </Link>
          <Button onClick={() => dialog.openWith()}>
            <Plus />
            Новая задача
          </Button>
        </div>
        {query.isLoading ? (
          <Skeleton className="h-40" />
        ) : query.isError ? (
          <Button onClick={() => void query.refetch()}>Повторить загрузку задач</Button>
        ) : visible.length ? (
          <NotebookList key={groupId ?? 'personal'} tasks={visible} onEdit={dialog.openWith} focus />
        ) : (
          <div className="empty-day">
            <Check />
            <h2>{completed.length ? 'На сегодня всё!' : 'Свободный день'}</h2>
            <p>Здесь появятся задачи на сегодня и без срока.</p>
          </div>
        )}
        {agenda.length > Math.max(3, running.length) && (
          <button
            className="ink-link more-today"
            aria-expanded={showAll}
            onClick={() => setShowAll(!showAll)}
          >
            {showAll ? 'Свернуть список' : 'Ещё ' + (agenda.length - visible.length)}
            <ChevronRight />
          </button>
        )}
        {late.length > 0 && (
          <Link className="nb-footer late" to={routes.tasks + '?filter=overdue'}>
            <AlarmClock />
            Остались с прошлых дней <b>{late.length}</b>
            <ChevronRight />
          </Link>
        )}
        {completed.length > 0 && (
          <details className="finished">
            <summary className="nb-footer">
              <Check />
              Готово сегодня <b>{completed.length}</b>
              <ChevronRight />
            </summary>
            <NotebookList tasks={completed} onEdit={dialog.openWith} />
          </details>
        )}
        <TaskDialog
          key={dialog.key}
          open={dialog.open}
          onOpenChange={dialog.setOpen}
          task={dialog.target}
          today
        />
      </section>
      <aside className="daily-rail">
        <Diary groupId={groupId} />
        <MonthBudget groupId={groupId} />
      </aside>
    </>
  )
}
