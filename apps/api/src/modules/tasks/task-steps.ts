import type { Prisma, TaskStep } from '@prisma/client'
import { MAX_STEPS, type StepCommand } from '@balance/contracts'
import { badRequest, notFound } from '../../common/api-error'
import type { TaskWithRelations } from './task.mapper'

function paused(step: TaskStep, now: Date) {
  const delta = step.startedAt ? Math.max(0, now.getTime() - step.startedAt.getTime()) : 0
  return { startedAt: null, elapsedMs: Math.min(step.minutes * 60_000, step.elapsedMs + delta) }
}

export async function pauseRunning(tx: Prisma.TransactionClient, taskId: string, now: Date) {
  const active = await tx.taskStep.findMany({ where: { taskId, startedAt: { not: null } } })
  for (const step of active) {
    await tx.taskStep.update({ where: { id: step.id }, data: paused(step, now) })
  }
}

/** Client sends an action, never elapsed time or the whole list. */
export async function applyStepCommand(
  tx: Prisma.TransactionClient,
  task: TaskWithRelations,
  command: StepCommand,
) {
  const taskId = task.id
  const now = new Date()
  if (command.action === 'add') {
    if (task.steps.length >= MAX_STEPS) throw badRequest('Слишком много подзадач')
    const position = (task.steps.at(-1)?.position ?? -1) + 1
    return tx.taskStep.create({ data: { taskId, position, title: command.title, minutes: command.minutes } })
  }
  const step = task.steps.find((s) => s.id === command.id)
  if (!step) throw notFound('Подзадача не найдена')
  const where = { id: step.id }
  const update = (data: Prisma.TaskStepUpdateInput) => tx.taskStep.update({ where, data })
  switch (command.action) {
    case 'remove':
      return tx.taskStep.delete({ where })
    case 'edit':
      return update({ title: command.title, minutes: command.minutes })
    case 'finish':
      return update({ ...paused(step, now), done: true })
    case 'reopen':
      if (!step.done) return
      return update({ done: false, elapsedMs: 0, startedAt: null })
    case 'pause':
      return update(paused(step, now))
    case 'reset':
      return update({ elapsedMs: 0, startedAt: null })
    case 'start':
      if (step.done) throw badRequest('Сначала верните подзадачу в работу')
      if (step.startedAt) return
      if (step.elapsedMs >= step.minutes * 60_000) throw badRequest('Сначала сбросьте таймер')
      await pauseRunning(tx, taskId, now)
      return update({ startedAt: now })
  }
}
