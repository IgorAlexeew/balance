import { useEffect, useState } from 'react'
import { Check, Play, Pause, RotateCcw } from '@/shared/ui/pen-icons'
import type { StepDTO, StepCommand } from '@balance/contracts'
import { clock, duration, remainingSeconds } from '@/entities/task'
import { Characters, Sparks } from '@/shared/ui/notebook'
import { PaintedWash } from '@/shared/ui/paper-ink'
import { PaperSurface, BrushLabel } from '@/shared/ui/paper-surface'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Dialog, DialogTitle, DialogDescription, DialogContent } from '@/shared/ui/dialog'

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
  pending: boolean
  back: () => void
}) {
  const [now, setNow] = useState(Date.now)
  const left = step.done ? 0 : remainingSeconds(step, now)
  const running = !!step.startedAt && left > 0
  useEffect(() => {
    if (!running) return
    const update = () => setNow(Date.now())
    const id = setInterval(update, 500)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', update)
    }
  }, [running])
  const toggle = () =>
    submit({ action: step.done ? 'reopen' : running ? 'pause' : !left ? 'reset' : 'start', id: step.id })
  const label = step.done
    ? 'Завершено'
    : !left
      ? 'Время вышло'
      : running
        ? 'В работе'
        : step.elapsedMs
          ? 'На паузе'
          : 'Готово к запуску'
  const toggleLabel = step.done
    ? 'Заново'
    : !left
      ? 'Сбросить'
      : running
        ? 'Пауза'
        : step.elapsedMs
          ? 'Продолжить'
          : 'Начать'
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent className="timer-sheet sm:max-w-xl" data-complete={step.done}>
        <Characters />
        <div className="timer-heading">
          <button type="button" className="timer-parent" onClick={back}>
            <BrushLabel>{parentTitle}</BrushLabel>
          </button>
          <DialogTitle>{step.title}</DialogTitle>
          <svg className="timer-swash" viewBox="0 0 170 20" aria-hidden="true">
            <path fill="#f590a3" d="M1 17Q0 8 12 7C47 1 124 -3 165 5L167 11C125 7 47 12 10 19Z" />
            <path fill="none" stroke="#e78399" strokeWidth="2" d="M4 13 Q91 -2 167 9" />
          </svg>
          <DialogDescription aria-live="polite">
            <PaperSurface seed="timer-status" hover={false} />
            {step.done ? <Check /> : running ? <Play /> : <Pause />}
            {label}
          </DialogDescription>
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
          <img src="/notebook/orb.webp" alt="" />
        </div>
        <div className="timer-actions">
          <button onClick={toggle} disabled={pending}>
            <PaperSurface seed="timer-toggle" />
            {running ? <Pause /> : step.done || !left ? <RotateCcw /> : <Play />}
            {toggleLabel}
          </button>
          <button
            onClick={() => (step.done ? back() : submit({ action: 'finish', id: step.id }))}
            disabled={pending}
          >
            <PaperSurface seed="timer-finish" />
            <Check />
            {step.done ? 'К списку' : 'Завершить'}
          </button>
        </div>
        <div className="timer-foot">
          {!step.done && (
            <button className="ink-link" onClick={back}>
              <BrushLabel>Все подзадачи</BrushLabel>
            </button>
          )}
          {!step.done && (
            <ConfirmDialog
              title="Сбросить таймер?"
              description="Отсчёт вернётся к начальной длительности."
              confirmLabel="Сбросить"
              trigger={
                <button className="ink-link" disabled={pending || (!step.elapsedMs && !step.startedAt)}>
                  <RotateCcw />
                  Сбросить
                </button>
              }
              onConfirm={() => submit({ action: 'reset', id: step.id })}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
