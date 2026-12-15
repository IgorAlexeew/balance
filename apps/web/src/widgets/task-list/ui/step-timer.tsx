import { useState, useCallback, useRef, useSyncExternalStore } from 'react'
import { Check, Play, Pause, RotateCcw, ArrowLeft, ListTodo, Plus } from '@/shared/ui/pen-icons'
import type { StepDTO, StepCommand } from '@balance/contracts'
import { clock, duration, remainingSeconds } from '@/entities/task'
import { Sparks } from '@/shared/ui/notebook'
import { PaintedWash } from '@/shared/ui/paper-ink'
import { PaperSurface } from '@/shared/ui/paper-surface'
import { InkText } from '@/shared/ui/ink-text'
import { Spinner } from '@/shared/ui/spinner'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { BookTitle } from './book-title'
import { BookBar } from './book-bar'
import { TimeScale } from './stopwatch'
import { PaperEdges } from '@/shared/ui/paper-edge'

/** One timeout per displayed second, using the server timestamp even after backgrounding. */
function useCountdown(step: StepDTO) {
  const expires =
    step.startedAt && !step.done ? Date.parse(step.startedAt) + step.minutes * 60000 - step.elapsedMs : 0
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!expires) return () => {}
      let timer: number
      function update() {
        clearTimeout(timer)
        notify()
        const left = expires - Date.now()
        if (left > 0 && !document.hidden) timer = window.setTimeout(update, (left % 1000 || 1000) + 5)
      }
      update()
      document.addEventListener('visibilitychange', update)
      return () => {
        clearTimeout(timer)
        document.removeEventListener('visibilitychange', update)
      }
    },
    [expires],
  )
  return useSyncExternalStore(subscribe, () => remainingSeconds(step, Date.now()))
}

export function EmptyTimer({ onAdd }: { onAdd: () => void }) {
  return (
    <section className="book-page timer-sheet timer-vacant" aria-label="Таймер">
      <PaperEdges page="timer" />
      <div>
        <img width="454" height="578" src="/notebook/orb-v7.webp" alt="" />
        <h2>Таймер</h2>
        <div className="book-swash" />
        <p>Добавьте подзадачу и выберите, сколько времени ей уделить.</p>
        <button type="button" className="timer-add" onClick={onAdd}>
          <PaperSurface seed="empty-timer" />
          <Plus />
          Добавить подзадачу
        </button>
      </div>
    </section>
  )
}

/** Keep the action on the page during a quick save. Longer requests get a drawn circle. */
function TimerIcon({ busy, icon: Icon }: { busy: boolean; icon: typeof Play }) {
  return (
    <span className="timer-icon">
      <Icon />
      {busy && <Spinner aria-label="Сохраняем" />}
    </span>
  )
}

export function StepTimer({
  step,
  parentTitle,
  close,
  submit,
  pending,
  back,
}: {
  parentTitle: string
  step: StepDTO
  close: () => void
  submit: (cmd: StepCommand) => void
  pending: StepCommand['action'] | undefined
  back: () => void
}) {
  const busy = !!pending
  const left = useCountdown(step)
  const time = clock(left)
  const toggle = useRef<HTMLButtonElement>(null)
  const state = step.done
    ? 'done'
    : !left
      ? 'expired'
      : step.startedAt
        ? 'running'
        : step.elapsedMs
          ? 'paused'
          : 'ready'
  const [confirmReset, askReset] = useState(false)
  const { label, action, caption, Icon } = (
    {
      done: { label: 'Завершено', action: 'reopen', caption: 'Заново', Icon: Check },
      running: { label: 'В работе', action: 'pause', caption: 'Пауза', Icon: Play },
      paused: { label: 'На паузе', action: 'start', caption: 'Продолжить', Icon: Pause },
      expired: { label: 'Время вышло', action: 'reset', caption: 'Сбросить', Icon: RotateCcw },
      ready: { label: 'Готово к запуску', action: 'start', caption: 'Начать', Icon: Play },
    } as const satisfies Record<
      string,
      { label: string; action: StepCommand['action']; caption: string; Icon: typeof Play }
    >
  )[state]
  const Primary = state === 'running' ? Pause : state === 'expired' ? RotateCcw : Play
  return (
    <section className="book-page timer-sheet" aria-label="Таймер" data-state={state}>
      <PaperEdges page="timer" />
      <BookBar
        timer
        back={back}
        actions={[
          !step.done && {
            label: 'Сбросить таймер',
            icon: RotateCcw,
            disabled: busy || state === 'ready',
            run: () => askReset(true),
          },
          { label: 'К подзадачам', icon: ArrowLeft, run: back },
          { label: 'К задачам', icon: ListTodo, run: close },
        ]}
      />
      <div className="timer-heading">
        <button type="button" className="timer-parent" onClick={back}>
          {parentTitle}
        </button>
        <BookTitle title={step.title} />
        <p role="status" className="timer-status">
          <PaperSurface key={state} seed="timer-status" hover={false} />
          <TimerIcon busy={pending === 'reset' && action !== 'reset'} icon={Icon} />
          <InkText>{label}</InkText>
        </p>
      </div>
      <div className="time-field">
        <PaintedWash />
        <div className="timer-reading" data-long={step.minutes >= 100}>
          <Sparks key={state} />
          <output role="timer" aria-label="Осталось" aria-live="off">
            {time.slice(0, -2)}
            <InkText>{time.slice(-2)}</InkText>
          </output>
          <p>
            Из <InkText>{duration(step.minutes)}</InkText>
          </p>
          <TimeScale left={left} minutes={step.minutes} />
        </div>
        <img src="/notebook/orb-v7.webp" alt="" width="454" height="578" />
      </div>
      <div className="timer-actions">
        <button
          ref={toggle}
          type="button"
          aria-busy={pending === action}
          aria-disabled={busy}
          onClick={() => {
            if (!pending) submit({ action, id: step.id })
          }}
        >
          <PaperSurface seed="timer-toggle" />
          <TimerIcon busy={pending === action} icon={Primary} />
          <InkText align="center">{caption}</InkText>
        </button>
        <button
          type="button"
          onClick={() => {
            if (!pending) {
              if (step.done) back()
              else submit({ action: 'finish', id: step.id })
            }
          }}
          aria-busy={pending === 'finish'}
          aria-disabled={busy || state === 'ready'}
          disabled={state === 'ready'}
        >
          <PaperSurface seed="timer-finish" />
          <TimerIcon busy={pending === 'finish'} icon={step.done ? ArrowLeft : Check} />
          <InkText align="center">{step.done ? 'К списку' : 'Завершить'}</InkText>
        </button>
      </div>
      <ConfirmDialog
        title="Сбросить таймер?"
        description="Отсчёт вернётся к начальной длительности."
        confirmLabel="Сбросить"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          toggle.current?.focus()
        }}
        open={confirmReset}
        onOpenChange={askReset}
        onConfirm={() => submit({ action: 'reset', id: step.id })}
      />
    </section>
  )
}
