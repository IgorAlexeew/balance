import { useId, useLayoutEffect, useRef } from 'react'
import { toast } from 'sonner'
import type { TaskDTO } from '@balance/contracts'
import { isApiError } from '@/shared/api'
import { Checkbox } from '@/shared/ui/checkbox'
import { useToggleTask } from '../model/use-toggle-task'

function explainFailure(error: Error) {
  return isApiError(error) && error.status >= 500 ? 'Не удалось сохранить отметку' : error.message
}

function isMarkVisible(button: HTMLButtonElement | null) {
  if (!button || button.closest('[inert], [aria-hidden=true]')) return false
  const box = button.getBoundingClientRect()
  return box.bottom > 0 && box.top < innerHeight
}

type Props = { task: TaskDTO; className?: string; withLabel?: boolean }

export function TaskDoneCheckbox({ task, className, withLabel }: Props) {
  const button = useRef<HTMLButtonElement>(null)
  const note = useRef<HTMLSpanElement>(null)
  const id = useId()
  const receipt = 'task-check-' + task.id
  const label = task.status === 'done' ? 'Вернуть' : 'Готово'
  const toggle = useToggleTask(task, (error) => {
    // A reply can arrive after the task has been folded or the page has changed.
    if (!withLabel || !isMarkVisible(button.current))
      toast.error(explainFailure(error), { id: receipt, position: 'bottom-center' })
  })
  const error = withLabel && toggle.error

  useLayoutEffect(() => {
    if (error && isMarkVisible(button.current))
      note.current?.closest('.task-tools')?.scrollIntoView({ block: 'nearest' })
  }, [error])

  const box = (
    <Checkbox
      ref={button}
      checked={task.status === 'done'}
      onCheckedChange={() => {
        if (toggle.isPending) return
        const tick = button.current
        if (tick && !isMarkVisible(tick)) {
          tick.scrollIntoView({ block: 'center', behavior: 'instant' })
        }
        if (toast.getToasts().some((note) => note.id === receipt)) toast.dismiss(receipt)
        toggle.mutate()
      }}
      aria-disabled={toggle.isPending}
      aria-busy={toggle.isPending}
      className={className}
      aria-label={`${label} — ${task.title}`}
      aria-describedby={error ? id : undefined}
    />
  )
  if (!withLabel) return box
  return (
    <>
      <label>
        {box}
        {label}
      </label>
      {error && (
        <span className="mark-notice" id={id} role="alert" ref={note}>
          <span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 19 9 10M5 22l3-5" stroke="#f792a9" strokeWidth="1.7" />
              <path
                d="m15 3-2.7 11m-1 5-.2.5"
                pathLength="1"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="3.5"
              />
            </svg>
            {explainFailure(error)}
          </span>
        </span>
      )}
    </>
  )
}
