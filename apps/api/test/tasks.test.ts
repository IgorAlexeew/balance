import { describe, expect, it } from 'vitest'
import { db } from './setup'
import { RemindersScheduler } from '../src/modules/reminders/reminders.scheduler'
import { clientFor, createGroup, createUser, testApp } from './helpers'

describe('tasks', () => {
  it('личная задача недоступна другим пользователям', async () => {
    const app = await testApp()
    const [anna, boris] = await Promise.all([createUser('Anna'), createUser('Boris')])
    const a = await clientFor(app, anna.id)
    const b = await clientFor(app, boris.id)

    const created = await a.post('/tasks', { title: 'Личное' })
    expect(created.status).toBe(201)
    const id = created.body.id

    expect(await a.get(`/tasks/${id}`)).toEqual({ status: 200, body: created.body })
    expect((await b.get(`/tasks/${id}`)).status).toBe(404)
    expect((await b.get('/tasks?scope=all')).body).toEqual([])
    expect((await b.patch(`/tasks/${id}`, { title: 'взлом' })).status).toBe(404)
    expect((await b.del(`/tasks/${id}`)).status).toBe(404)
  })

  it('переход по напоминанию учитывает текущее расположение задачи и права получателя', async () => {
    const app = await testApp()
    const [anna, boris] = await Promise.all([createUser('Anna'), createUser('Boris')])
    const group = await createGroup(anna.id, [boris.id])
    const a = await clientFor(app, anna.id)
    const b = await clientFor(app, boris.id)
    const { body: task } = await a.post('/tasks', {
      title: 'Встреча',
      groupId: group.id,
      assigneeId: boris.id,
      reminder: { type: 'daily', time: '18:00' },
    })
    await app.get(RemindersScheduler).processDue(new Date(task.reminder.nextFireAt))
    const [notice] = (await b.get('/notifications')).body
    expect(notice.taskId).toBe(task.id)
    const url = '/tasks/' + notice.taskId
    expect((await b.get(url)).body).toMatchObject({ id: task.id, groupId: group.id, status: 'todo' })
    await a.patch(url, { status: 'done', title: 'Новый заголовок' })
    expect((await b.get(url)).body).toMatchObject({ title: 'Новый заголовок', status: 'done' })
    await a.patch(url, { groupId: null })
    const inaccessible = await b.get(url)
    expect(inaccessible.status).toBe(404)
    expect((await a.get(url)).body.groupId).toBeNull()
    await a.del(url)
    expect(await a.get(url)).toEqual(inaccessible)
  })

  it('групповую задачу видят участники; исполнитель — только участник группы', async () => {
    const app = await testApp()
    const [anna, boris, eve] = await Promise.all([createUser('Anna'), createUser('Boris'), createUser('Eve')])
    const group = await createGroup(anna.id, [boris.id])
    const a = await clientFor(app, anna.id)

    const bad = await a.post('/tasks', { title: 'Купить хлеб', groupId: group.id, assigneeId: eve.id })
    expect(bad.status).toBe(400)

    const ok = await a.post('/tasks', { title: 'Купить хлеб', groupId: group.id, assigneeId: boris.id })
    expect(ok.status).toBe(201)

    const b = await clientFor(app, boris.id)
    const list = await b.get(`/tasks?scope=${group.id}`)
    expect(list.body.map((t: { title: string }) => t.title)).toEqual(['Купить хлеб'])

    const e = await clientFor(app, eve.id)
    expect((await e.get(`/tasks?scope=${group.id}`)).status).toBe(403)
  })

  it('перенос в личные снимает исполнителя; completedAt не перезаписывается', async () => {
    const app = await testApp()
    const [anna, boris] = await Promise.all([createUser('Anna'), createUser('Boris')])
    const group = await createGroup(anna.id, [boris.id])
    const a = await clientFor(app, anna.id)
    const { body: task } = await a.post('/tasks', { title: 'T', groupId: group.id, assigneeId: boris.id })

    const moved = await a.patch(`/tasks/${task.id}`, { groupId: null })
    expect(moved.body.groupId).toBeNull()
    expect(moved.body.assigneeId).toBeNull()

    const done = await a.patch(`/tasks/${task.id}`, { status: 'done' })
    const again = await a.patch(`/tasks/${task.id}`, { status: 'done', title: 'T2' })
    expect(again.body.completedAt).toBe(done.body.completedAt)
  })

  it('напоминание «в срок» без срока — 400', async () => {
    const app = await testApp()
    const anna = await createUser('Anna')
    const a = await clientFor(app, anna.id)
    const res = await a.post('/tasks', { title: 'T', reminder: { type: 'at_deadline' } })
    expect(res.status).toBe(400)
  })

  it('планировщик уведомляет исполнителя ровно один раз', async () => {
    const app = await testApp()
    const [anna, boris] = await Promise.all([createUser('Anna'), createUser('Boris')])
    const group = await createGroup(anna.id, [boris.id])
    const a = await clientFor(app, anna.id)
    // Срок через 90 минут, напоминание «за 60 минут»
    const deadline = new Date(Date.now() + 90 * 60_000).toISOString()
    const scheduler = app.get(RemindersScheduler)
    const processDueReminders = (now: Date) => scheduler.processDue(now)
    const { body: task } = await a.post('/tasks', {
      title: 'Оплатить',
      groupId: group.id,
      assigneeId: boris.id,
      deadline,
      reminder: { type: 'before', offsetMinutes: 60 },
    })
    const nextFireAt = new Date(task.reminder.nextFireAt)
    expect(nextFireAt.getTime()).toBe(Date.parse(deadline) - 60 * 60_000)

    // Ещё рано
    expect(await processDueReminders(new Date())).toBe(0)

    // Наступило время: два параллельных тика не дублируют уведомление
    const now = new Date(nextFireAt.getTime() + 1000)
    const [first, second] = await Promise.all([processDueReminders(now), processDueReminders(now)])
    expect(first + second).toBe(1)
    expect(await processDueReminders(now)).toBe(0)

    const notifications = await db.userNotification.findMany()
    expect(notifications).toHaveLength(1)
    expect(notifications[0]!.userId).toBe(boris.id)
  })

  it('сортировка: незавершённые, затем по сроку (без срока в конце), затем новые; фильтры статуса', async () => {
    const app = await testApp()
    const anna = await createUser('Anna')
    const a = await clientFor(app, anna.id)
    const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString()
    await a.post('/tasks', { title: 'done', status: 'done', deadline: day(-5) })
    await a.post('/tasks', { title: 'no deadline old' })
    await a.post('/tasks', { title: 'later', deadline: day(3) })
    await a.post('/tasks', { title: 'overdue', deadline: day(-1) })
    await a.post('/tasks', { title: 'no deadline new' })

    const titles = async (q: string) =>
      (await a.get(`/tasks${q}`)).body.map((t: { title: string }) => t.title)
    expect(await titles('')).toEqual(['overdue', 'later', 'no deadline new', 'no deadline old', 'done'])
    expect(await titles('?status=done')).toEqual(['done'])
    expect(await titles('?status=overdue')).toEqual(['overdue'])
  })

  it('удаление задачи удаляет и напоминание', async () => {
    const app = await testApp()
    const anna = await createUser('Anna')
    const a = await clientFor(app, anna.id)
    const { body: task } = await a.post('/tasks', { title: 'T', reminder: { type: 'daily', time: '09:00' } })
    expect((await a.del(`/tasks/${task.id}`)).status).toBe(200)
    expect(await db.reminder.count()).toBe(0)
  })
})

describe('шаги задачи', () => {
  it('проверяет доступ и принадлежность шага, ставит предыдущий таймер на паузу', async () => {
    const app = await testApp()
    const owner = await createUser('Olga')
    const member = await createUser('Max')
    const other = await createUser('Dima')
    const group = await createGroup(owner.id, [member.id])
    const a = await clientFor(app, owner.id)
    const b = await clientFor(app, member.id)
    const c = await clientFor(app, other.id)
    const steps = [
      { title: 'Открыть файл', minutes: 5 },
      { title: 'Написать план', minutes: 20 },
    ]
    const { body: task } = await a.post('/tasks', { title: 'Доклад', groupId: group.id, steps })
    const { body: personal } = await a.post('/tasks', { title: 'Другое', steps })
    const url = '/tasks/' + task.id + '/steps'
    const id = task.steps[0].id
    const next = task.steps[1].id
    expect((await c.post(url, { action: 'start', id })).status).toBe(404)
    expect((await b.post(url, { action: 'remove', id: personal.steps[0].id })).status).toBe(404)
    expect((await b.post('/tasks/' + personal.id + '/steps', { action: 'add', ...steps[0] })).status).toBe(
      404,
    )
    expect((await b.post(url, { action: 'add', title: ' ', minutes: 10 })).status).toBe(400)
    expect((await b.post(url, { action: 'edit', id, title: 'Шаг', minutes: 120 })).status).toBe(400)
    const started = await b.post(url, { action: 'start', id })
    expect(started.body.steps[0].startedAt).toBeTruthy()
    expect((await b.post(url, { action: 'start', id })).body.steps[0].startedAt).toBe(
      started.body.steps[0].startedAt,
    )
    await db.taskStep.update({ where: { id }, data: { startedAt: new Date(Date.now() - 3200) } })
    const switched = await a.post(url, { action: 'start', id: next })
    expect(switched.body.steps[0].elapsedMs).toBeGreaterThanOrEqual(3200)
    expect(switched.body.steps[0].startedAt).toBeNull()
    expect(switched.body.steps[1].startedAt).toBeTruthy()
    expect((await a.post(url, { action: 'pause', id: next })).body.steps[1].startedAt).toBeNull()
    expect((await b.post(url, { action: 'reset', id })).body.steps[0].elapsedMs).toBe(0)
    await a.post(url, { action: 'finish', id })
    const done = await a.post(url, { action: 'finish', id: next })
    expect(done.body.status).toBe('done')
    expect(done.body.completedAt).toBeTruthy()
    await db.taskStep.update({ where: { id }, data: { elapsedMs: 3500 } })
    const reopened = await b.post(url, { action: 'reopen', id })
    expect(reopened.body.completedAt).toBeNull()
    expect(reopened.body.steps.find((step: { id: string }) => step.id === id)).toMatchObject({
      elapsedMs: 0,
      startedAt: null,
      done: false,
    })
    expect((await b.post(url, { action: 'remove', id })).body.steps).toHaveLength(1)
    expect((await b.post(url, { action: 'add', title: 'Выводы', minutes: 5 })).body.status).toBe('todo')
    expect(
      (await a.post(url, { action: 'edit', id: next, title: 'Введение', minutes: 25 })).body.steps[0].title,
    ).toBe('Введение')
    await a.del('/tasks/' + task.id)
    expect(await db.taskStep.count({ where: { taskId: task.id } })).toBe(0)
  })
})
