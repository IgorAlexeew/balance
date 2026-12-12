import { useCallback, useId, useState, useSyncExternalStore } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, ChevronDown, Clock3, Pencil, Play, Plus, BellRing } from 'lucide-react'
import { toast } from 'sonner'
import { MAX_STEPS, type TaskDTO, type StepCommand, type StepDTO } from '@balance/contracts'
import {
  taskKeys,
  taskApi,
  planSteps,
  stepLabel,
  duration,
  humanizeReminder,
  isOverdueTask,
  PRIORITY_LABELS,
} from '@/entities/task'
import { TaskDoneCheckbox } from '@/features/task-complete'
import { DeleteTaskButton } from '@/features/task-delete'
import { fmtTime, relativeDay } from '@/shared/lib/format'
import { Characters, Sparks } from '@/shared/ui/notebook'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/shared/ui/dialog'
import { InkBurst } from './ink-burst'
import { StepTimer } from './step-timer'
import { StepEditor } from './step-editor'

type Panel = { kind: 'detail' } | { kind: 'timer'; id: string } | { kind: 'editor'; id?: string }

// The list needs just one wake-up at expiry, independent of the ticking dialog.
function useElapsedStep(steps: StepDTO[]) {
  const running = steps.find((s) => !s.done && s.startedAt)
  const expires = running?.startedAt
    ? Date.parse(running.startedAt) + running.minutes * 60_000 - running.elapsedMs
    : 0
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!expires || expires <= Date.now()) return () => {}
      const handle = window.setTimeout(notify, Math.max(0, expires - Date.now()) + 10)
      document.addEventListener('visibilitychange', notify)
      return () => {
        clearTimeout(handle)
        document.removeEventListener('visibilitychange', notify)
      }
    },
    [expires],
  )
  const finished = useSyncExternalStore(subscribe, () => !!expires && Date.now() >= expires)
  return finished ? running?.id : undefined
}

function TaskDetails({
  task,
  show,
  close,
}: {
  task: TaskDTO
  show: (panel: Panel) => void
  close: () => void
}) {
  const expired = useElapsedStep(task.steps)
  const plan = planSteps(task.steps)
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent className="task-sheet sm:max-w-xl">
        <div className="sheet-heading">
          <Characters />
          <DialogTitle>{task.title}</DialogTitle>
          <DialogDescription>
            {plan.done.length} из {task.steps.length} готово
          </DialogDescription>
        </div>
        <div className="step-menu">
          {plan.active && (
            <button className="ink-link" onClick={() => show({ kind: 'timer', id: plan.active!.id })}>
              <Clock3 />
              Открыть таймер
            </button>
          )}
          <button
            disabled={task.steps.length >= MAX_STEPS}
            className="ink-link"
            onClick={() => show({ kind: 'editor' })}
          >
            <Plus />
            Добавить подзадачу
          </button>
        </div>
        <h3>
          Подзадачи <Sparks />
        </h3>
        <ul className="step-rows">
          {plan.ordered.map((step) => (
            <li
              key={step.id}
              data-tone={
                step.done ? 'done' : plan.active === step ? 'active' : plan.next === step ? 'next' : 'later'
              }
            >
              <button onClick={() => show({ kind: 'timer', id: step.id })}>
                {step.done ? <Check /> : step === plan.active ? <Clock3 /> : <Play />}
                <span>
                  {step.title}
                  <small>{stepLabel(step, plan, step.id === expired)}</small>
                </span>
                <small>{duration(step.minutes)}</small>
              </button>
              <button
                aria-label={'Изменить подзадачу «' + step.title + '»'}
                onClick={() => show({ kind: 'editor', id: step.id })}
              >
                <Pencil />
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}

function NotebookTask({
  task,
  expanded,
  toggle,
  onEdit,
  tone,
}: {
  task: TaskDTO
  expanded: boolean
  toggle: () => void
  onEdit: (task: TaskDTO) => void
  tone: string
}) {
  const id = useId()
  const expired = useElapsedStep(task.steps)
  const plan = planSteps(task.steps)
  const [panel, show] = useState<Panel | null>(null)
  const close = () => show(null)
  const detail = () => show({ kind: 'detail' })
  const client = useQueryClient()
  const change = useMutation({
    mutationFn: (cmd: StepCommand) => taskApi.step(task.id, cmd),
    onSuccess: (updated, cmd) => {
      if (cmd.action === 'finish')
        toast.success(updated.status === 'done' ? 'Задача выполнена' : 'Подзадача выполнена')
      if (cmd.action === 'finish' || cmd.action === 'reopen') close()
      if (cmd.action === 'add' || cmd.action === 'edit' || cmd.action === 'remove') {
        if (updated.steps.length) detail()
        else close()
      }
      client.setQueriesData<TaskDTO[]>({ queryKey: taskKeys.all }, (old) =>
        old?.map((t) => (t.id === updated.id ? updated : t)),
      )
      void client.invalidateQueries({ queryKey: taskKeys.all })
    },
    onError: (e: Error) => toast.error(e.message),
  })
  const step = panel && 'id' in panel ? task.steps.find((s) => s.id === panel.id) : undefined
  const activate = (s: StepDTO) => {
    if (!s.done && !s.startedAt && s.elapsedMs < s.minutes * 60000) {
      change.mutate({ action: 'start', id: s.id }, { onSuccess: () => show({ kind: 'timer', id: s.id }) })
    } else show({ kind: 'timer', id: s.id })
  }
  const done = task.status === 'done'
  const deadline = task.deadline && relativeDay(task.deadline) + ', ' + fmtTime(task.deadline)
  return (
    <article className="nb-task" data-tone={done ? 'done' : tone} data-open={expanded}>
      <InkBurst className="task-cover" expanded={expanded} controls={id} onClick={toggle}>
        <span className="cover-title">
          <strong className="pencil-hover">{task.title}</strong>
          <span className="cover-meta">
            {task.steps.length > 0 ? (
              <span>
                {plan.done.length} из {task.steps.length} готово
              </span>
            ) : done ? (
              'Готово'
            ) : null}
            {deadline && (
              <span className={isOverdueTask(task) ? 'is-late' : ''}>
                <Clock3 />
                {deadline}
              </span>
            )}
            {!deadline && !task.steps.length && !done && <span>{task.assigneeName ?? 'Без срока'}</span>}
          </span>
        </span>
        <ChevronDown className="cover-chevron" />
        {done ? <Check className="cover-check" /> : <Sparks />}
      </InkBurst>
      <div className="unfold" id={id} inert={!expanded} aria-hidden={!expanded}>
        <div>
          <div className="nb-inside">
            {task.description && <p className="task-note">{task.description}</p>}
            <div className="step-preview">
              {plan.preview.map((s) => (
                <div
                  className="step-wrap"
                  key={s.id}
                  data-tone={
                    s.done ? 'done' : s === plan.active ? 'active' : s === plan.next ? 'next' : 'later'
                  }
                >
                  <InkBurst className="step-card" onClick={() => activate(s)} disabled={change.isPending}>
                    <span className="step-tab">{stepLabel(s, plan, s.id === expired)}</span>
                    <span className="step-text">
                      <strong>
                        {s.done && <Check />}
                        {s.title}
                      </strong>
                      {!s.done && (
                        <span>
                          <Play />
                          <span className="pencil-hover">
                            {s.startedAt || s.elapsedMs >= s.minutes * 60000
                              ? 'К таймеру'
                              : s.elapsedMs
                                ? 'Продолжить'
                                : 'Взять в работу'}
                          </span>
                        </span>
                      )}
                    </span>
                    <small>
                      <Clock3 />
                      {duration(s.minutes)}
                    </small>
                  </InkBurst>
                </div>
              ))}
            </div>
            <div className="task-tools">
              {!task.steps.length ? (
                <label>
                  <TaskDoneCheckbox task={task} />
                  {done ? 'Вернуть' : 'Готово'}
                </label>
              ) : null}
              <button type="button" onClick={task.steps.length ? detail : () => show({ kind: 'editor' })}>
                {!task.steps.length && <Plus />}
                <span className="pencil-hover">{task.steps.length ? 'Все подзадачи' : 'Подзадача'}</span>
              </button>
              <button aria-label={'Редактировать задачу «' + task.title + '»'} onClick={() => onEdit(task)}>
                <Pencil />
              </button>
              <DeleteTaskButton task={task} />
            </div>
            {(task.reminder || task.assigneeName || task.groupId || task.priority !== 'medium') && (
              <div className="nb-meta">
                {task.reminder && (
                  <span>
                    <BellRing />
                    {humanizeReminder(task.reminder)}
                  </span>
                )}
                {task.assigneeName && <span>Для {task.assigneeName}</span>}
                {task.groupId && task.createdByName && <span>От {task.createdByName}</span>}
                {task.priority !== 'medium' && <span>{PRIORITY_LABELS[task.priority]} приоритет</span>}
              </div>
            )}
          </div>
        </div>
      </div>
      {panel?.kind === 'detail' && <TaskDetails task={task} show={show} close={close} />}
      {panel?.kind === 'timer' && step && (
        <StepTimer
          step={step}
          pending={change.isPending}
          submit={change.mutate}
          close={close}
          back={detail}
        />
      )}
      {panel?.kind === 'editor' && (
        <StepEditor
          step={step}
          pending={change.isPending}
          submit={change.mutate}
          close={task.steps.length ? detail : close}
        />
      )}
    </article>
  )
}

export function NotebookList({
  tasks,
  onEdit,
  focus = false,
}: {
  tasks: TaskDTO[]
  onEdit: (task: TaskDTO) => void
  focus?: boolean
}) {
  const [open, setOpen] = useState<string | null | undefined>(focus ? undefined : null)
  const selected =
    open === undefined || (focus && open && !tasks.some((task) => task.id === open)) ? tasks[0]?.id : open
  return (
    <div className="nb-list">
      {tasks.map((task, i) => (
        <NotebookTask
          task={task}
          key={task.id}
          expanded={selected === task.id}
          tone={selected === task.id || (!selected && i === 0) ? 'active' : i % 2 ? 'next' : 'later'}
          toggle={() => setOpen(selected === task.id ? null : task.id)}
          onEdit={onEdit}
        />
      ))}
    </div>
  )
}
