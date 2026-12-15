import { useLayoutEffect, useRef } from 'react'
import { animateUnlessReduced } from '@/shared/lib/motion'
import { FieldError } from '@/shared/ui/field'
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
  const list = useRef<HTMLDivElement>(null)
  const change = useRef<{ index: number; height: number } | null>(null)
  const count = steps.fields.length

  function rememberHeight(index: number) {
    if (list.current) change.current = { index, height: list.current.offsetHeight }
  }

  // Update the actual fields and the keyboard target immediately. Only the gap
  // left by the removed row, or the new row itself, takes time to open or close.
  useLayoutEffect(() => {
    const before = change.current
    change.current = null
    if (!before || !list.current) return
    const row = list.current.children[before.index]
    if (!(row instanceof HTMLElement)) return
    const delta = list.current.offsetHeight - before.height
    const frames =
      delta > 0
        ? {
            height: ['0px', row.offsetHeight + 'px'],
            clipPath: ['inset(0 0 100%)', 'inset(-5px)'],
            opacity: [0.3, 1],
          }
        : { marginTop: [-delta + 'px', '0px'] }
    const animation = animateUnlessReduced(row, frames, {
      duration: 215,
      easing: 'cubic-bezier(.15,.64,.27,1)',
    })
    return () => animation?.cancel()
  }, [count])

  function append() {
    rememberHeight(count)
    steps.append({ title: '', minutes: 15 })
  }

  function remove(index: number) {
    rememberHeight(index)
    const remaining = count - 1
    steps.remove(index)
    if (remaining) {
      const next = Math.min(index, remaining - 1)
      requestAnimationFrame(() => form.setFocus(`steps.${next}.title`))
    } else add.current?.focus()
  }

  return (
    <div ref={list} className="step-fields" role="group" aria-label="Подзадачи">
      {steps.fields.map((step, i) => {
        const error = errors.steps?.[i]
        const message = 'step-error-' + step.id
        return (
          <div key={step.id}>
            <span className="step-index" aria-hidden="true">
              {i + 1}
            </span>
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
            <span className="step-unit">мин</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={'Убрать шаг ' + (i + 1)}
              onClick={() => remove(i)}
            >
              <X />
            </Button>
            <FieldError id={message}>
              {error && (
                <>
                  {error.title && 'Введите название подзадачи. '}
                  {error.minutes && 'Укажите целое число минут от 1 до 119.'}
                </>
              )}
            </FieldError>
          </div>
        )
      })}
      {count < MAX_STEPS ? (
        <button ref={add} className="new-step" type="button" onClick={append}>
          <span className="step-plus" aria-hidden="true">
            <Plus />
          </span>
          Добавить подзадачу
        </button>
      ) : (
        <p role="status">В одной задаче может быть до {MAX_STEPS} подзадач.</p>
      )}
    </div>
  )
}
