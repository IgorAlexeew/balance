import { useState, type FormEvent } from 'react'
import { stepInputSchema, type StepDTO, type StepCommand } from '@balance/contracts'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { Dialog, DialogTitle, DialogDescription, DialogContent, DialogFooter } from '@/shared/ui/dialog'

export function StepEditor({
  step,
  close,
  submit,
  pending,
}: {
  step?: StepDTO
  close: () => void
  submit: (cmd: StepCommand) => void
  pending: boolean
}) {
  const [error, setError] = useState('')
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    const result = stepInputSchema.safeParse({
      title: fields.get('title'),
      minutes: Number(fields.get('minutes')),
    })
    if (!result.success) {
      setError('Укажите название и время от 1 до 119 минут.')
      return
    }
    if (!pending)
      submit(step ? { action: 'edit', id: step.id, ...result.data } : { action: 'add', ...result.data })
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
    >
      <DialogContent className="step-editor sm:max-w-lg">
        <DialogTitle>{step ? 'Редактировать подзадачу' : 'Новая подзадача'}</DialogTitle>
        <DialogDescription className="sr-only">
          Одно действие, которое можно выполнить за один подход.
        </DialogDescription>
        <form className="grid gap-4" onSubmit={save} noValidate>
          <label className="grid gap-1 font-bold">
            Название
            <Input
              name="title"
              autoFocus
              defaultValue={step?.title}
              maxLength={160}
              placeholder="Например, разобрать одну полку"
            />
          </label>
          <label className="grid gap-1 font-bold">
            Длительность, мин
            <Input
              name="minutes"
              type="number"
              inputMode="numeric"
              min={1}
              max={119}
              defaultValue={step?.minutes ?? 15}
            />
          </label>
          <small>От 1 до 119 минут</small>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              Отмена
            </Button>
            <Button type="submit" disabled={pending}>
              Готово
            </Button>
          </DialogFooter>
          {step && (
            <ConfirmDialog
              title="Удалить подзадачу?"
              description={step.title}
              trigger={
                <button type="button" className="text-destructive font-extrabold">
                  Удалить подзадачу
                </button>
              }
              onConfirm={() => submit({ action: 'remove', id: step.id })}
            />
          )}
        </form>
      </DialogContent>
    </Dialog>
  )
}
