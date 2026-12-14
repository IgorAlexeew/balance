import { Disclosure } from '@/shared/ui/disclosure'
import { useState } from 'react'
import { isSameDay } from 'date-fns'
import { Plus, ArrowRight, AlarmClock, Check, ChevronDown, ChevronRight, Users } from '@/shared/ui/pen-icons'
import { PenTrace } from '@/shared/ui/pen-trace'
import { PageLink } from '@/shared/ui/page-link'
import type { TaskDTO } from '@balance/contracts'
import { useActiveGroup } from '@/entities/family-group'
import { isOverdueTask, useTasks } from '@/entities/task'
import { TaskDialog } from '@/features/task-edit'
import { LoadingTasks, NotebookList, TaskPlaceholder, TaskWorkspace } from '@/widgets/task-list'
import { routes } from '@/shared/config'
import { useDialogState } from '@/shared/lib/use-dialog-state'
import { Button } from '@/shared/ui/button'
import { BrushLabel } from '@/shared/ui/paper-surface'
import { Characters, PaperCorners } from '@/shared/ui/notebook'
import { Diary } from './diary'
import { MonthBudget } from './month-budget'

export function DashboardPage() {
  const { groupId, group } = useActiveGroup()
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
  const limit = Math.max(4, running.length)
  const visible = showAll ? agenda : agenda.slice(0, limit)
  const completed = tasks.filter((t) => t.completedAt && isSameDay(t.completedAt, now))
  return (
    <>
      <section className="paper today">
        <PaperCorners />
        <div className="today-head">
          <button
            type="button"
            className="quick-task"
            aria-label="Новая задача"
            title="Новая задача"
            onClick={() => dialog.openWith()}
          >
            <Plus>
              <PenTrace d="M4.6 12.5l15-.4" color="#bf2850" />
            </Plus>
          </button>
          <Characters />
          <h1 tabIndex={-1}>
            <span>Сегодня</span>
          </h1>
          {groupId && (
            <p className="today-family">
              <Users />
              <span>{group?.name ?? 'Задачи семьи'}</span>
            </p>
          )}
        </div>
        {query.isLoading ? (
          <LoadingTasks />
        ) : query.isError ? (
          <TaskPlaceholder title="Задачи не загрузились" hint={query.error.message}>
            <Button onClick={() => void query.refetch()}>Повторить</Button>
          </TaskPlaceholder>
        ) : visible.length ? (
          <NotebookList key={groupId ?? 'personal'} tasks={visible} onEdit={dialog.openWith} focus />
        ) : (
          <TaskPlaceholder
            title={completed.length ? 'На сегодня всё!' : 'Свободный день'}
            hint={
              completed.length
                ? 'Завершённые дела можно посмотреть ниже.'
                : 'Здесь появятся задачи на сегодня и дела без срока.'
            }
            checked={!!completed.length}
          />
        )}
        {agenda.length > limit && (
          <button
            className="ink-link more-today"
            aria-expanded={showAll}
            onClick={() => setShowAll(!showAll)}
          >
            <BrushLabel>{showAll ? 'Свернуть список' : 'Ещё ' + (agenda.length - visible.length)}</BrushLabel>
            <ChevronDown />
          </button>
        )}
        {late.length > 0 && (
          <PageLink className="nb-footer late" to={routes.tasks + '?filter=overdue'}>
            <AlarmClock />
            <BrushLabel>Остались с прошлых дней</BrushLabel> <b>{late.length}</b>
            <ChevronRight />
          </PageLink>
        )}
        {completed.length > 0 && (
          <Disclosure className="finished">
            <summary className="nb-footer">
              <Check />
              <BrushLabel>Готово сегодня</BrushLabel> <b>{completed.length}</b>
              <ChevronRight />
            </summary>
            <NotebookList tasks={completed} onEdit={dialog.openWith} />
          </Disclosure>
        )}
        <div className="today-actions">
          <PageLink className="ink-link" to={routes.tasks}>
            <BrushLabel>Все задачи</BrushLabel> <ArrowRight />
          </PageLink>
          <Button onClick={() => dialog.openWith()}>
            <Plus />
            Новая задача
          </Button>
        </div>
        <TaskWorkspace />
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
