import { useLayoutEffect, useRef, useState } from 'react'
import { Dialog } from 'radix-ui'
import { revealFocus } from '@/shared/lib/reveal-focus'
import { useMediaQuery } from '@/shared/lib/use-media-query'
import { MAX_STEPS, type TaskDTO, type StepDTO } from '@balance/contracts'
import { useActiveGroup } from '@/entities/family-group'
import { useTasks, planSteps, stepPhase, stepLabel, duration } from '@/entities/task'
import { Sparks } from '@/shared/ui/notebook'
import { PaperEdges } from '@/shared/ui/paper-edge'
import { Check, Clock3, Plus, Pencil, ArrowRight, Pause } from '@/shared/ui/pen-icons'
import { PenTrace } from '@/shared/ui/pen-trace'
import { InkText } from '@/shared/ui/ink-text'
import { PaperSurface } from '@/shared/ui/paper-surface'
import { keepOpenOnToast } from '@/shared/ui/dialog'
import { Button } from '@/shared/ui/button'
import { useListInk } from './use-list-ink'
import { BookTitle } from './book-title'
import { BookBar } from './book-bar'
import { FirstStep } from './first-step'
import { EmptyTimer, StepTimer } from './step-timer'
import { LoadingTasks, TaskPlaceholder } from './task-placeholder'
import { StepEditor } from './step-editor'
import { useStepActions, useTaskPages, useElapsedStep } from './use-step-actions'

export function TaskWorkspace() {
  const { taskId, stepId, open, close, restoreFocus } = useTaskPages()
  if (!taskId) return null
  return (
    <Dialog.Root
      open
      onOpenChange={(shown) => {
        if (!shown) close()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="book-backdrop" />
        <Dialog.Content
          className="book-workspace"
          onFocusCapture={revealFocus}
          onCloseAutoFocus={restoreFocus}
          onInteractOutside={keepOpenOnToast}
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            const page = e.currentTarget as HTMLElement
            if (!page.contains(document.activeElement)) page.focus({ preventScroll: true })
          }}
        >
          <Dialog.Title className="sr-only">Подзадачи и таймер</Dialog.Title>
          <TaskView
            key={taskId}
            taskId={taskId}
            stepId={stepId}
            select={(id) => open(taskId, id)}
            close={close}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

type ViewProps = { stepId: string | null; select: (id?: string) => void; close: () => void }
function TaskView({ taskId, ...props }: ViewProps & { taskId: string }) {
  const { groupId } = useActiveGroup()
  const query = useTasks('all', groupId)
  const task = query.data?.find((item) => item.id === taskId)
  if (task) return <Spread task={task} {...props} />
  return (
    <div className="book-page task-notice">
      <PaperEdges page="list" />
      <BookBar back={props.close} />
      {query.isPending ? (
        <LoadingTasks title="Открываем задачу…" />
      ) : (
        <div className="unavailable-task" role="status">
          <TaskPlaceholder
            title={query.isError ? 'Не удалось открыть задачу' : 'Задача недоступна'}
            hint={
              query.isError
                ? 'Проверьте соединение и попробуйте ещё раз.'
                : 'Проверьте, в какой группе вы открыли блокнот. Задачу могли удалить.'
            }
          >
            {query.isError && <Button onClick={() => void query.refetch()}>Повторить</Button>}
            <Button variant="outline" onClick={props.close}>
              К списку задач
            </Button>
          </TaskPlaceholder>
        </div>
      )}
    </div>
  )
}

const twoPages = matchMedia('(min-width: 880px)')

function focusStep(book: HTMLElement, id: string) {
  const button = book.querySelector<HTMLButtonElement>('.step-open[data-step-id="' + CSS.escape(id) + '"]')
  if (!button) return false
  button.focus({ preventScroll: true })
  const bounds = button.getBoundingClientRect()
  if (bounds.top < 0 || bounds.bottom > innerHeight) button.scrollIntoView({ block: 'center' })
  return true
}

function Spread({ task, stepId, select, close }: ViewProps & { task: TaskDTO }) {
  const [editing, edit] = useState<StepDTO | 'new' | null>(null)
  const change = useStepActions(task.id)
  const wide = useMediaQuery(twoPages)
  const plan = planSteps(task.steps)
  const selected = task.steps.find((step) => step.id === stepId)
  const timer = selected ?? plan.active ?? plan.done.at(-1)
  const root = useRef<HTMLDivElement>(null)
  const current = selected?.id
  const previous = useRef<{ step: string | undefined } | null>(null)
  useLayoutEffect(() => {
    const node = root.current!
    const heading = node.querySelector<HTMLElement>(current ? '.timer-heading h1' : '.task-sheet h1')
    const last = previous.current
    previous.current = { step: current }
    // Keep focus on controls that survived a turn of the device or a timer command.
    if (
      last &&
      last.step === current &&
      (wide || node.contains(document.activeElement) || document.querySelector('.dialog-sheet'))
    )
      return
    if (current && heading?.closest('.timer-sheet')?.contains(document.activeElement)) return
    if (!current && last?.step && focusStep(node, last.step)) return
    heading?.focus({ preventScroll: true })
    if (!wide) node.parentElement?.scrollTo(0, 0)
    else if (!current) node.querySelector('.task-sheet')?.scrollTo(0, 0)
  }, [current, wide])
  return (
    <div ref={root} className="book-spread" data-view={current ? 'timer' : 'list'}>
      {(wide || !current) && (
        <TaskSheet
          task={task}
          plan={plan}
          timer={timer}
          select={select}
          close={close}
          edit={edit}
          saving={change.status}
        />
      )}
      {(wide || current) && (
        <div className="timer-column" key={timer?.id}>
          {timer ? (
            <StepTimer
              parentTitle={task.title}
              step={timer}
              pending={change.isPending ? change.variables.action : undefined}
              submit={(cmd) => {
                if (!selected) select(timer.id)
                change.mutate(cmd)
              }}
              back={() => {
                if (selected) select()
                else focusStep(root.current!, timer.id)
              }}
              close={close}
            />
          ) : (
            <EmptyTimer onAdd={() => edit('new')} />
          )}
        </div>
      )}
      {editing && (
        <StepEditor
          message={change.message}
          step={editing === 'new' ? undefined : editing}
          returnFocus={() => {
            const target =
              editing !== 'new'
                ? root.current?.querySelector<HTMLButtonElement>(
                    '.step-open[data-step-id="' + CSS.escape(editing.id) + '"] + .edit-step',
                  )
                : null
            const fallback =
              root.current?.querySelector<HTMLButtonElement>('.add-step:not(:disabled)') ??
              root.current?.querySelector<HTMLButtonElement>('.book-icon')
            ;(target ?? fallback)?.focus()
          }}
          close={() => edit(null)}
          pending={change.isPending}
          submit={(cmd) =>
            change.mutate(cmd, {
              onSuccess: () => {
                edit(null)
                if (cmd.action === 'remove' && cmd.id === stepId) select()
              },
            })
          }
        />
      )}
    </div>
  )
}
function TaskSheet({
  task,
  plan,
  timer,
  select,
  close,
  edit,
  saving,
}: Omit<ViewProps, 'stepId'> & {
  task: TaskDTO
  plan: ReturnType<typeof planSteps>
  timer: StepDTO | undefined
  edit: (step: StepDTO | 'new') => void
  saving: ReturnType<typeof useStepActions>['status']
}) {
  const rows = useListInk<HTMLUListElement>(plan.ordered)
  const canAdd = task.steps.length < MAX_STEPS
  const expired = useElapsedStep(task.steps)
  return (
    <section className="book-page task-sheet" aria-label="Подзадачи">
      <PaperEdges page="list" />
      <BookBar
        back={close}
        actions={[
          timer && { label: 'Открыть таймер', icon: Clock3, run: () => select(timer.id) },
          { label: 'Добавить подзадачу', icon: Plus, disabled: !canAdd, run: () => edit('new') },
        ]}
      />
      <BookTitle title={task.title} />
      <h2>
        Подзадачи{' '}
        {task.steps.length > 0 && (
          <>
            <Sparks />
            <span className="page-count">
              <span className="sr-only">Готово </span>
              <InkText>{plan.done.length.toString()}</InkText> из {task.steps.length}
            </span>
          </>
        )}
      </h2>
      {!task.steps.length && <FirstStep />}
      <ul
        ref={rows}
        className="step-rows"
        data-even={task.steps.length <= 6 && task.steps.every((step) => step.title.length <= 20)}
      >
        {plan.ordered.map((step) => {
          const phase = stepPhase(step, plan, step.id === expired)
          const Icon = {
            done: Check,
            running: Clock3,
            paused: Pause,
            next: ArrowRight,
            later: null,
            expired: Clock3,
          }[phase]
          return (
            <li
              key={step.id}
              className="step-row"
              data-tone={phase}
              aria-current={timer === step ? 'step' : undefined}
            >
              <PaperSurface seed={step.id} />
              <button
                type="button"
                className="step-open"
                data-long={step.title.length > 24}
                data-step-id={step.id}
                onClick={() => select(step.id)}
              >
                {Icon ? <Icon /> : <i />}
                <span>
                  {step.title}
                  <small>
                    <InkText>{stepLabel(step, plan, step.id === expired)}</InkText>
                  </small>
                </span>
                <time dateTime={'PT' + step.minutes + 'M'}>
                  <InkText>{duration(step.minutes)}</InkText>
                </time>
              </button>
              <button
                type="button"
                className="edit-step"
                onClick={() => edit(step)}
                aria-label={'Изменить подзадачу «' + step.title + '»'}
              >
                <Pencil>
                  <PenTrace d="M6.5 21.3Q13 20.7 21 21" />
                </Pencil>
              </button>
            </li>
          )
        })}
      </ul>
      <button type="button" className="add-step" disabled={!canAdd} onClick={() => edit('new')}>
        <PaperSurface seed="add-step" />
        <Plus />
        {task.steps.length ? 'Подзадача' : 'Добавить подзадачу'}
      </button>
      <button type="button" className="book-return" onClick={close}>
        <PaperSurface seed="return" />К задачам
      </button>
      <p role="status" className="save-label">
        {!canAdd
          ? `В задаче уже ${MAX_STEPS} подзадач`
          : saving === 'pending'
            ? 'Сохраняем…'
            : saving === 'error'
              ? 'Не удалось сохранить'
              : 'Изменения сохраняются автоматически'}
      </p>
    </section>
  )
}
