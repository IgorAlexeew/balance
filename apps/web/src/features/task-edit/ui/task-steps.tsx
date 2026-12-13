import { useRef } from 'react'
import { useFieldArray, type UseFormReturn } from 'react-hook-form'
import { MAX_STEPS } from '@balance/contracts'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Plus, X } from '@/shared/ui/pen-icons'
import type { TaskFormValues } from '../model/task-form'

export function TaskSteps({ form }: { form: UseFormReturn<TaskFormValues> }) {
  const steps = useFieldArray({ control: form.control, name: 'steps' })
  const add = useRef<HTMLButtonElement>(null)
  const { errors } = form.formState

  function remove(index: number) {
    const count = steps.fields.length - 1
    steps.remove(index)
    if (count) {
      const next = Math.min(index, count - 1)
      requestAnimationFrame(() => form.setFocus(`steps.${next}.title`))
    } else add.current?.focus()
  }

  return (
    <div className="step-fields" role="group" aria-label="Подзадачи">
      {steps.fields.map((step, i) => {
        const error = errors.steps?.[i]
        const message = 'step-error-' + step.id
        return (
          <div key={step.id}>
            <Input
              aria-label={'Подзадача ' + (i + 1)}
              placeholder="Что сделать?"
              maxLength={160}
              {...form.register(`steps.${i}.title`)}
              aria-invalid={Boolean(error?.title)}
              aria-describedby={error?.title ? message : undefined}
            />
            <Input
              aria-label={'Минуты для шага ' + (i + 1)}
              type="number"
              inputMode="numeric"
              min={1}
              max={119}
              {...form.register(`steps.${i}.minutes`, { valueAsNumber: true })}
              aria-invalid={Boolean(error?.minutes)}
              aria-describedby={error?.minutes ? message : undefined}
            />
            <span>мин</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={'Убрать шаг ' + (i + 1)}
              onClick={() => remove(i)}
            >
              <X />
            </Button>
            {error && (
              <small id={message} role="alert">
                {error.title && 'Введите название подзадачи. '}
                {error.minutes && 'Укажите целое число минут от 1 до 119.'}
              </small>
            )}
          </div>
        )
      })}
      {steps.fields.length < MAX_STEPS ? (
        <button
          ref={add}
          className="new-step"
          type="button"
          onClick={() => steps.append({ title: '', minutes: 15 })}
        >
          <svg aria-hidden="true" focusable="false">
            <rect width="100%" height="100%" fill="url(#add-hatch)" mask="url(#add-hatch-center)" />
          </svg>
          <Plus />
          Добавить подзадачу
        </button>
      ) : (
        <p role="status">В одной задаче может быть до {MAX_STEPS} подзадач.</p>
      )}
    </div>
  )
}
