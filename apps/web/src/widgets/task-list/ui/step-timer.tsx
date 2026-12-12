import { useEffect, useState } from 'react'
import { Check, Play, Pause, RotateCcw } from 'lucide-react'
import type { StepDTO, StepCommand } from '@balance/contracts'
import { clock, duration, remainingSeconds } from '@/entities/task'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Dialog, DialogTitle, DialogDescription, DialogContent } from '@/shared/ui/dialog'

export function StepTimer({
  step,
  close,
  submit,
  pending,
  back,
}: {
  step: StepDTO
  close: () => void
  submit: (cmd: StepCommand) => void
  pending: boolean
  back: () => void
}) {
  const [now, setNow] = useState(Date.now)
  const left = remainingSeconds(step, now)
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
  const toggle = () => submit({ action: running ? 'pause' : 'start', id: step.id })
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent className="timer-sheet sm:max-w-lg">
        <DialogTitle>{step.title}</DialogTitle>
        <DialogDescription aria-live="polite">
          {step.done
            ? 'Готово'
            : !left
              ? 'Время вышло'
              : running
                ? 'В работе'
                : step.elapsedMs
                  ? 'На паузе'
                  : 'Готово к запуску'}
        </DialogDescription>
        <div className="time-field">
          <div>
            <output role="timer" aria-label="Осталось" aria-live="off">
              {clock(left)}
            </output>
            <p>из {duration(step.minutes)}</p>
          </div>
          <img src="/notebook/orb.webp" alt="" />
        </div>
        {step.done ? (
          <Button onClick={() => submit({ action: 'reopen', id: step.id })} disabled={pending}>
            Вернуть в работу
          </Button>
        ) : (
          <div className="timer-actions">
            <Button variant="outline" onClick={toggle} disabled={!left || pending}>
              {running ? <Pause /> : <Play />}
              {running ? 'Пауза' : step.elapsedMs ? 'Продолжить' : 'Начать'}
            </Button>
            <Button onClick={() => submit({ action: 'finish', id: step.id })} disabled={pending}>
              <Check />
              Готово
            </Button>
          </div>
        )}
        <div className="flex flex-wrap justify-between gap-2">
          <button className="ink-link" onClick={back}>
            Все подзадачи
          </button>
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
