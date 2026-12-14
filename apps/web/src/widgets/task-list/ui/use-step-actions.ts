import { captureMotion } from '@/shared/lib/motion'
import { useCallback, useSyncExternalStore } from 'react'
import { useLocation, useSearchParams, useNavigate } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { TaskDTO, StepCommand, StepDTO } from '@balance/contracts'
import { taskKeys, taskApi } from '@/entities/task'
import { useDialogError } from '@/shared/ui/dialog'

// The list needs just one wake-up at expiry, independent of the ticking dialog.
export function useElapsedStep(steps: StepDTO[]) {
  const running = steps.find((s) => !s.done && s.startedAt)
  const expires = running?.startedAt
    ? Date.parse(running.startedAt) + running.minutes * 60_000 - running.elapsedMs
    : 0
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!expires || expires <= Date.now()) return () => {}
      const handle = window.setTimeout(notify, Math.max(0, expires - Date.now()) + 10)
      document.addEventListener('visibilitychange', notify)
      return () => {
        clearTimeout(handle)
        document.removeEventListener('visibilitychange', notify)
      }
    },
    [expires],
  )
  const finished = useSyncExternalStore(subscribe, () => !!expires && Date.now() >= expires)
  return finished ? running?.id : undefined
}

export function useStepActions(taskId: string) {
  const client = useQueryClient()
  const failure = useDialogError()
  const mutation = useMutation({
    mutationFn: (cmd: StepCommand) => taskApi.step(taskId, cmd),
    onSuccess: (updated) => {
      client.setQueriesData<TaskDTO[]>({ queryKey: taskKeys.all }, (old) =>
        old?.map((t) => (t.id === updated.id ? updated : t)),
      )
      void client.invalidateQueries({ queryKey: taskKeys.all })
    },
    onError: failure.onError,
    onMutate: failure.onMutate,
  })
  return { ...mutation, message: failure.message }
}

/** Keep the notebook page and its scroll position underneath the spread. */
export function useTaskPages() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const taskId = params.get('task')
  const stepId = params.get('step')
  const open = (task: string, step?: string) => {
    const next = new URLSearchParams(params)
    next.set('task', task)
    if (step) next.set('step', step)
    else next.delete('step')
    setParams(next, {
      replace: !!taskId,
      viewTransition: captureMotion.matches && (!taskId || matchMedia('(width < 880px)').matches),
      preventScrollReset: true,
      state: taskId ? location.state : { fromNotebook: true, originStep: step },
    })
  }
  const close = () => {
    if (location.state?.fromNotebook) {
      void navigate(-1)
      return
    }
    const next = new URLSearchParams(params)
    next.delete('task')
    next.delete('step')
    setParams(next, { replace: true, preventScrollReset: true, viewTransition: captureMotion.matches })
  }
  function restoreFocus(event: Event) {
    event.preventDefault()
    if (!taskId) return
    const task = document.querySelector<HTMLElement>('[data-task-id="' + CSS.escape(taskId) + '"]')
    const step = location.state?.originStep
    const target = step
      ? task?.querySelector<HTMLButtonElement>('[data-step-id="' + CSS.escape(step) + '"]')
      : task?.querySelector<HTMLButtonElement>('.open-subtasks')
    const completed = task?.closest('details:not([open])')?.querySelector('summary')
    const fallback =
      task?.querySelector<HTMLButtonElement>('.task-cover') ??
      document.querySelector<HTMLElement>('main [role=tab][aria-selected=true]') ??
      document.querySelector<HTMLElement>('main h1')
    const button = completed ?? (target && !target.closest('[inert]') && !target.disabled ? target : fallback)
    if (!button) return
    button.focus({ preventScroll: true })
    const box = button.getBoundingClientRect()
    if (box.top < 0 || box.bottom > innerHeight) button.scrollIntoView({ block: 'nearest' })
  }
  return { taskId, stepId, open, close, restoreFocus }
}
