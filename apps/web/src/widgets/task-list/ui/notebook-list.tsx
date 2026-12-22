import { dialogTriggerProps } from '@/shared/lib/use-dialog-state'
import { PaperSurface, BrushLabel } from '@/shared/ui/paper-surface'
import { Button } from '@/shared/ui/button'
import { useId, useState, useLayoutEffect, useRef } from 'react'
import { preload } from 'react-dom'
import { useElapsedStep, useStepActions, useTaskPages } from './use-step-actions'
import { Check, ChevronDown, Clock3, Pencil, Play, Plus, BellRing, ArrowRight } from '@/shared/ui/pen-icons'
import { type TaskDTO, type StepDTO } from '@balance/contracts'
import {
  planSteps,
  stepLabel,
  stepPhase,
  duration,
  humanizeReminder,
  isOverdueTask,
  PRIORITY_LABELS,
} from '@/entities/task'
import { TaskDoneCheckbox } from '@/features/task-complete'
import { DeleteTaskButton } from '@/features/task-delete'
import { fmtTime, relativeDay } from '@/shared/lib/format'
import { Spinner } from '@/shared/ui/spinner'
import { Sparks } from '@/shared/ui/notebook'
import { useCompletionInk, useListInk } from './use-list-ink'
import { PenTrace } from '@/shared/ui/pen-trace'
import { StepEditor } from './step-editor'

type TaskProps = { task: TaskDTO; onEdit: (task: TaskDTO) => void }

function NotebookTask({
  task,
  onEdit,
  tone,
  defaultOpen,
  inAgenda,
  match,
}: TaskProps & {
  match?: string
  tone: 'active' | 'next' | 'later'
  defaultOpen: boolean
  inAgenda: boolean
}) {
  const id = useId()
  const article = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const node = article.current!
    return () => {
      if (!node.contains(document.activeElement) && !node.querySelector('[aria-busy=true]')) return
      const neighbor = node.nextElementSibling ?? node.previousElementSibling
      const section = node.closest('main')
      requestAnimationFrame(() => {
        if (document.activeElement !== document.body || node.isConnected) return
        const adjacent = neighbor?.isConnected ? neighbor.querySelector<HTMLElement>('.task-cover') : null
        const fallback = section?.querySelector<HTMLElement>('.task-cover,.quick-task,.page-actions button')
        ;(adjacent ?? fallback)?.focus()
      })
    }
  }, [])
  const [expanded, setExpanded] = useState(defaultOpen)
  const [toggled, setToggled] = useState(false)
  function toggle() {
    setToggled(true)
    setExpanded(!expanded)
  }
  const doneCount = task.steps.filter((s) => s.done).length
  const done = task.status === 'done'
  const pigment = done ? 'done' : tone
  useCompletionInk(article, pigment, expanded)
  // Keep the printed corners decoded in WebKit while resizing the list.
  preload('/notebook/wash-' + pigment + '.webp', { as: 'image' })
  const deadline = task.deadline && relativeDay(task.deadline) + ', ' + fmtTime(task.deadline)
  return (
    <article
      ref={article}
      className="nb-task"
      data-task-id={task.id}
      data-tone={pigment}
      data-open={expanded}
      data-toggled={toggled || undefined}
    >
      <span className="group-paint" aria-hidden="true">
        <i className="cover-wash" />
        <span className="wash-window">
          <i className="wash-grain" />
        </span>
      </span>
      <button
        type="button"
        className="ink-hit task-cover"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={toggle}
      >
        <PaperSurface shape="tag" seed={task.id} />
        <span className="cover-title">
          <strong data-long={task.title.length > 55}>{task.title}</strong>
          {match && (
            <span className="found-step">
              <span>Подзадача</span> {match}
            </span>
          )}
          <span className="cover-meta">
            {(task.steps.length > 0 || done) && (
              <span>
                {done && <Check className="cover-check" />}
                {task.steps.length ? `${doneCount} из ${task.steps.length} готово` : 'Готово'}
              </span>
            )}
            {deadline && (!inAgenda || !task.steps.length) && (
              <span className={isOverdueTask(task) ? 'is-late' : ''}>
                <Clock3 />
                {deadline}
              </span>
            )}
            {!deadline && !task.steps.length && !done && <span>{task.assigneeName ?? 'Без срока'}</span>}
          </span>
        </span>
        <ChevronDown className="cover-chevron" />
        {!done && <Sparks />}
      </button>
      <div className="unfold" id={id} inert={!expanded} aria-hidden={!expanded}>
        <div>
          {(expanded || toggled) && (
            <TaskDetails task={task} onEdit={onEdit} date={inAgenda && task.steps.length ? deadline : null} />
          )}
        </div>
      </div>
    </article>
  )
}

/** Build the row outlines and subscribe to timer changes only when the group has been opened. */
function TaskDetails({ task, onEdit, date }: TaskProps & { date: string | null }) {
  const expired = useElapsedStep(task.steps)
  const plan = planSteps(task.steps)
  const [adding, setAdding] = useState(false)
  const { open } = useTaskPages()
  const detail = () => open(task.id)
  const change = useStepActions(task.id)
  const starting = change.isPending && change.variables.action === 'start' && change.variables.id
  const activate = (step: StepDTO) => {
    const timer = () => open(task.id, step.id)
    if (!step.done && !step.startedAt && step.elapsedMs < step.minutes * 60_000) {
      change.mutate({ action: 'start', id: step.id }, { onSuccess: timer })
    } else timer()
  }
  return (
    <>
      <div className="nb-inside">
        {task.description && <p className="task-note">{task.description}</p>}
        <div
          className="step-preview"
          data-even={task.steps.length <= 6 && task.steps.every((s) => s.title.length <= 20)}
        >
          {plan.ordered.map((s) => (
            <div className="step-wrap" key={s.id} data-tone={stepPhase(s, plan, s.id === expired)}>
              <button
                type="button"
                className="ink-hit step-card"
                data-step-id={s.id}
                onClick={() => {
                  if (!change.isPending) activate(s)
                }}
                aria-busy={starting === s.id}
                aria-disabled={change.isPending}
              >
                <PaperSurface shape="card" seed={s.id} />
                <span className="step-tab" hidden={stepPhase(s, plan, s.id === expired) === 'later'}>
                  {stepLabel(s, plan, s.id === expired)}
                </span>
                <span className="step-name">
                  {s.done && <Check />}
                  <strong>{s.title}</strong>
                </span>
                {!s.done && (
                  <span className="step-action">
                    {starting === s.id ? <Spinner aria-label="Запускаем таймер" /> : <Play />}
                    <span>
                      {s.startedAt || s.elapsedMs >= s.minutes * 60000
                        ? 'К таймеру'
                        : s.elapsedMs
                          ? 'Продолжить'
                          : 'Взять в работу'}
                    </span>
                  </span>
                )}
                <small>
                  <Clock3 />
                  {duration(s.minutes)}
                </small>
              </button>
            </div>
          ))}
        </div>
        <div className="task-tools" data-steps={!!task.steps.length}>
          {!task.steps.length && <TaskDoneCheckbox task={task} withLabel />}
          <button
            type="button"
            {...dialogTriggerProps}
            className="open-subtasks"
            onClick={task.steps.length ? detail : () => setAdding(true)}
          >
            {!task.steps.length && <Plus />}
            <BrushLabel>{task.steps.length ? 'Все подзадачи' : 'Подзадача'}</BrushLabel>
            {!!task.steps.length && <ArrowRight />}
          </button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            {...dialogTriggerProps}
            aria-label={'Редактировать задачу «' + task.title + '»'}
            onClick={() => onEdit(task)}
          >
            <Pencil>
              <PenTrace d="M6.5 21.3Q13 20.7 21 21" />
            </Pencil>
          </Button>
          <DeleteTaskButton task={task} />
        </div>
        {(date || task.reminder || task.assigneeName || task.groupId || task.priority !== 'medium') && (
          <div className="nb-meta">
            {date && (
              <span>
                <Clock3 />
                {date}
              </span>
            )}
            {task.reminder && (
              <span>
                <BellRing />
                {humanizeReminder(task.reminder)}
              </span>
            )}
            {task.assigneeName && <span>Исполнитель · {task.assigneeName}</span>}
            {task.groupId && task.createdByName && <span>Автор · {task.createdByName}</span>}
            {task.priority !== 'medium' && <span>{PRIORITY_LABELS[task.priority]} приоритет</span>}
          </div>
        )}
      </div>
      {adding && (
        <StepEditor
          message={change.message}
          pending={change.isPending}
          submit={(cmd) =>
            change.mutate(cmd, {
              onSuccess: () => {
                setAdding(false)
                detail()
              },
            })
          }
          close={() => setAdding(false)}
        />
      )}
    </>
  )
}
export function NotebookList({
  tasks,
  onEdit,
  openTaskId,
  focus = false,
  matchingSteps,
}: {
  matchingSteps?: ReadonlyMap<string, string>
  openTaskId?: string
  tasks: TaskDTO[]
  onEdit: (task: TaskDTO) => void
  focus?: boolean
}) {
  const rows = useListInk<HTMLDivElement>(tasks)
  return (
    <div ref={rows} className="nb-list">
      {tasks.map((task, i) => (
        <NotebookTask
          key={task.id}
          task={task}
          onEdit={onEdit}
          tone={i === 0 ? 'active' : i === 1 ? 'next' : 'later'}
          defaultOpen={focus ? i === 0 : task.id === openTaskId}
          inAgenda={focus}
          match={matchingSteps?.get(task.id)}
        />
      ))}
    </div>
  )
}
