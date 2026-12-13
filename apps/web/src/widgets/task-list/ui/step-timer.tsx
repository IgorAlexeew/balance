import { useState, useCallback, useRef, useSyncExternalStore } from 'react'
import { Check, Play, Pause, RotateCcw, ArrowLeft, ListTodo, Plus } from '@/shared/ui/pen-icons'
import type { StepDTO, StepCommand } from '@balance/contracts'
import { clock, duration, remainingSeconds } from '@/entities/task'
import { Sparks } from '@/shared/ui/notebook'
import { PaintedWash } from '@/shared/ui/paper-ink'
import { PaperSurface } from '@/shared/ui/paper-surface'
import { Spinner } from '@/shared/ui/spinner'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { BookTitle } from './book-title'
import { BookBar } from './book-bar'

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

function TimerCorners() {
  return (
    <svg className="timer-corners" viewBox="0 0 580 800" preserveAspectRatio="none" aria-hidden="true">
      <path
        filter="url(#brushwash)"
        fill="#9ed8f1"
        d="M-15-14h205c-15 28-34 36-68 49-26 10-53 8-79 10C4 48-11 72-18 89ZM-11 713c27 33 54 43 85 53 30 9 51 27 62 43H-17Z"
      />
      <path
        filter="url(#brushwash)"
        fill="#f6c0ca"
        d="M598-16H424c6 32 16 63 44 82 36 25 72 13 96 63 10 20 19 31 32 40ZM592 691c-13 13-23 35-44 52-24 20-74 24-110 32-31 7-67 16-92 37h252Z"
      />
    </svg>
  )
}

export function EmptyTimer({ onAdd }: { onAdd: () => void }) {
  return (
    <section className="book-page timer-sheet timer-vacant" aria-label="Таймер">
      <TimerCorners />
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
      <TimerCorners />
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
          <PaperSurface seed="timer-status" hover={false} />
          {pending === 'reset' && action !== 'reset' ? <Spinner aria-label="Сохраняем" /> : <Icon />}
          {label}
        </p>
      </div>
      <div className="time-field">
        <PaintedWash />
        <div className="timer-reading" data-long={left >= 6000}>
          <Sparks />
          <output role="timer" aria-label="Осталось" aria-live="off">
            {clock(left)}
          </output>
          <p>Из {duration(step.minutes)}</p>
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
          {pending === action ? <Spinner aria-label="Сохраняем" /> : <Primary />}
          {caption}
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
          {pending === 'finish' ? <Spinner aria-label="Сохраняем" /> : step.done ? <ArrowLeft /> : <Check />}
          {step.done ? 'К списку' : 'Завершить'}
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
