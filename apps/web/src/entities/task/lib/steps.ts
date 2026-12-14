import type { StepDTO } from '@balance/contracts'

export function remainingSeconds(step: StepDTO, now: number) {
  const running = step.startedAt ? Math.max(0, now - Date.parse(step.startedAt)) : 0
  return Math.max(0, Math.ceil((step.minutes * 60_000 - step.elapsedMs - running) / 1000))
}

export function duration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  return [hours && hours + ' ч', minutes % 60 && (minutes % 60) + ' мин'].filter(Boolean).join(' ')
}

export function clock(seconds: number) {
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
}

/** Sort only the view. Saving the task still uses its original step order. */
export function planSteps(steps: StepDTO[]) {
  const done = steps.filter((step) => step.done)
  const open = steps.filter((step) => !step.done)
  const running = open.filter((step) => step.startedAt)
  const paused = open.filter((step) => !step.startedAt && step.elapsedMs > 0)
  const ready = open.filter((step) => !step.startedAt && step.elapsedMs === 0)
  const ordered = [...done, ...running, ...paused, ...ready]
  return { ordered, done, active: running[0] ?? paused[0] ?? ready[0], next: ready[0] }
}

export function stepPhase(step: StepDTO, plan: ReturnType<typeof planSteps>, expired = false) {
  if (step.done) return 'done'
  if (expired || step.elapsedMs >= step.minutes * 60000) return 'expired'
  if (step.startedAt) return 'running'
  if (step.elapsedMs) return 'paused'
  return step === plan.next ? 'next' : 'later'
}

const labels = {
  done: 'Готово',
  expired: 'Время вышло',
  running: 'В работе',
  paused: 'На паузе',
  next: 'Дальше',
  later: 'В очереди',
}

export function stepLabel(step: StepDTO, plan: ReturnType<typeof planSteps>, expired = false) {
  return labels[stepPhase(step, plan, expired)]
}
