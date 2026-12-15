import { Disclosure } from '@/shared/ui/disclosure'
import { useState } from 'react'
import { format, isSameDay } from 'date-fns'
import { ru } from 'date-fns/locale'
import {
  Plus,
  DrawnPlus,
  ArrowRight,
  AlarmClock,
  Check,
  ChevronDown,
  ChevronRight,
  Users,
} from '@/shared/ui/pen-icons'
import { PageLink } from '@/shared/ui/page-link'
import type { TaskDTO } from '@balance/contracts'
import { useActiveGroup } from '@/entities/family-group'
import { isOverdueTask, useTasks } from '@/entities/task'
import { TaskDialog } from '@/features/task-edit'
import { LoadingTasks, NotebookList, TaskPlaceholder, TaskWorkspace } from '@/widgets/task-list'
import { routes } from '@/shared/config'
import { dialogTriggerProps, useDialogState } from '@/shared/lib/use-dialog-state'
import { Button } from '@/shared/ui/button'
import { BrushLabel } from '@/shared/ui/paper-surface'
import { Characters, CornerStroke } from '@/shared/ui/notebook'
import { PaperEdges } from '@/shared/ui/paper-edge'
import { PaperPlane } from './paper-plane'
import { Diary } from './diary'
import { MonthBudget } from './month-budget'

function jumpToWeek() {
  const week = document.getElementById('my-week')
  week?.querySelector('a')?.focus({ preventScroll: true })
  week?.scrollIntoView({
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    block: 'start',
  })
}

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
      <section className="paper today" data-quiet={(!visible.length && query.isSuccess) || undefined}>
        <PaperEdges page="today" />
        <div className="today-head">
          <button
            type="button"
            {...dialogTriggerProps}
            className="quick-task"
            aria-label="Новая задача"
            title="Новая задача"
            onClick={() => dialog.openWith()}
          >
            <CornerStroke />
            <DrawnPlus />
          </button>
          <Characters />
          <h1 tabIndex={-1}>
            <span>Сегодня</span>
          </h1>
          {visible.length > 0 && (
            <button type="button" className="date-jump" aria-controls="my-week" onClick={jumpToWeek}>
              <BrushLabel>{format(now, 'EEEE, d MMMM', { locale: ru })}</BrushLabel>
              <ChevronDown />
            </button>
          )}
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
          <div className="day-break">
            <PaperPlane finished={completed.length > 0} />
            <h2>{completed.length ? 'На сегодня всё!' : 'Свободный день'}</h2>
            <p>
              {completed.length
                ? 'Все намеченные дела сделаны.'
                : 'Здесь появятся задачи на\u00a0сегодня и\u00a0дела без\u00a0срока.'}
            </p>
          </div>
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
          <Button {...dialogTriggerProps} onClick={() => dialog.openWith()}>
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
