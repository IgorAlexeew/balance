import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { stepInputSchema, type StepDTO, type StepCommand } from '@balance/contracts'
import { duration } from '@/entities/task'
import { Button, SubmitButton } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Dialog, DialogTitle, DialogDescription, DialogContent, DialogFooter } from '@/shared/ui/dialog'

export function StepEditor({
  step,
  close,
  submit,
  pending,
  message,
  returnFocus,
}: {
  step?: StepDTO
  close: () => void
  submit: (cmd: StepCommand) => void
  pending: boolean
  message: ReactNode
  returnFocus?: () => void
}) {
  const id = useId()
  const [title, setTitle] = useState(step?.title ?? '')
  const [minutes, setMinutes] = useState(String(step?.minutes ?? 15))
  const [attempted, setAttempted] = useState(false)
  const fields = { title, minutes: Number(minutes) }
  const validTime = stepInputSchema.shape.minutes.safeParse(fields.minutes).success
  const titleError = attempted && !stepInputSchema.shape.title.safeParse(title).success
  const timeError = attempted && !validTime

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (pending) return
    const result = stepInputSchema.safeParse(fields)
    if (!result.success) {
      setAttempted(true)
      const field = result.error.issues[0]?.path[0]
      e.currentTarget
        .querySelector<HTMLInputElement>(field === 'title' ? '[name="title"]' : '[name="minutes"]')
        ?.focus()
      return
    }
    submit(step ? { action: 'edit', id: step.id, ...result.data } : { action: 'add', ...result.data })
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent
        className="step-editor"
        {...(returnFocus && {
          onCloseAutoFocus: (event: Event) => {
            event.preventDefault()
            returnFocus()
          },
        })}
      >
        <DialogTitle>{step ? 'Редактировать подзадачу' : 'Новая подзадача'}</DialogTitle>
        <DialogDescription className="sr-only">Назовите шаг и укажите время для таймера.</DialogDescription>
        <form onSubmit={save} noValidate aria-busy={pending}>
          <div className="grid gap-1">
            <label htmlFor={id + '-title'}>Название</label>
            <Input
              id={id + '-title'}
              name="title"
              autoFocus
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={160}
              aria-invalid={titleError}
              aria-describedby={titleError ? id + '-error' : undefined}
              placeholder="Например, разобрать обувь"
            />
            {titleError && (
              <span id={id + '-error'} role="alert">
                Введите название подзадачи
              </span>
            )}
          </div>
          <div className="grid gap-1">
            <label htmlFor={id + '-minutes'}>Длительность, мин</label>
            <Input
              id={id + '-minutes'}
              name="minutes"
              type="number"
              inputMode="numeric"
              min={1}
              max={119}
              required
              placeholder="Например, 45"
              aria-invalid={timeError}
              aria-describedby={id + '-hint'}
              value={minutes}
              onChange={(event) => setMinutes(event.target.value)}
            />
          </div>
          <small id={id + '-hint'} role={timeError ? 'alert' : undefined}>
            {timeError
              ? 'Укажите целое число от 1 до 119'
              : validTime && fields.minutes >= 60
                ? duration(fields.minutes)
                : 'От 1 до 119 минут'}
          </small>
          <DialogFooter>
            {message}
            <Button type="button" variant="outline" onClick={close}>
              Отмена
            </Button>
            <SubmitButton busy={pending}>{pending ? 'Сохраняем…' : 'Готово'}</SubmitButton>
            {step && (
              <ConfirmDialog
                title="Удалить подзадачу?"
                description={step.title}
                trigger={
                  <Button type="button" disabled={pending} className="text-destructive" variant="ghost">
                    Удалить подзадачу
                  </Button>
                }
                onConfirm={() => submit({ action: 'remove', id: step.id })}
              />
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
