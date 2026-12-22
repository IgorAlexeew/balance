import * as C from '../packages/contracts/src/index.ts'
import { buildBudgetSummary } from '../apps/api/src/modules/budget/budget-summary.ts'
import { applyStepCommand, pauseRunning } from '../apps/api/src/modules/tasks/task-steps.ts'
import { computeNextFireAt } from '../apps/api/src/modules/reminders/schedule.ts'
import { ApiError, badRequest, notFound, forbidden } from '../apps/api/src/common/api-error.ts'
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz'

const id = () => crypto.randomUUID()
const stamp = () => new Date().toISOString()
const profile = (name, timezone) => ({ id: id(), name, timezone, image: null, email: null })
const invite = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(C.INVITE_CODE_LENGTH)),
    (n) => C.INVITE_CODE_ALPHABET[n % 32],
  ).join('')
const member = (u, role = 'member') => ({
  id: id(),
  userId: u.id,
  name: u.name,
  image: null,
  role,
  joinedAt: stamp(),
})
const group = (u, values) => ({
  id: id(),
  ownerId: u.id,
  inviteCode: invite(),
  createdAt: stamp(),
  members: [member(u, 'owner')],
  description: null,
  ...values,
})
const step = (title, minutes, done = false) => ({
  id: id(),
  title,
  minutes,
  done,
  elapsedMs: 0,
  startedAt: null,
})
const record = (u, values) => ({
  id: id(),
  createdAt: stamp(),
  groupId: null,
  userId: u.id,
  userName: u.name,
  description: null,
  ...values,
})
function schedule(t, timezone) {
  const r = t.reminder
  if (!r) return
  if (!t.deadline && ['before', 'at_deadline'].includes(r.type)) throw badRequest('Укажите срок выполнения')
  const next =
    t.status === 'done'
      ? null
      : computeNextFireAt(
          { ...r, daysOfWeek: r.daysOfWeek?.join(','), fireAt: r.fireAt ? new Date(r.fireAt) : null },
          { timezone, after: new Date(), deadline: t.deadline ? new Date(t.deadline) : null },
        )
  t.reminder = {
    time: null,
    daysOfWeek: [],
    offsetMinutes: null,
    fireAt: null,
    ...r,
    nextFireAt: next?.toISOString() ?? null,
  }
}
function task(u, input) {
  const { steps = [], ...rest } = input
  const t = {
    id: id(),
    createdById: u.id,
    createdByName: u.name,
    createdAt: stamp(),
    updatedAt: stamp(),
    description: null,
    groupId: null,
    status: 'todo',
    priority: 'medium',
    deadline: null,
    assigneeId: null,
    assigneeName: null,
    reminder: null,
    ...rest,
    completedAt: input.status === 'done' ? stamp() : null,
    steps: steps.map((s) => step(s.title, s.minutes, s.done || input.status === 'done')),
  }
  schedule(t, u.timezone)
  return t
}
export function freshBook(tz) {
  const zone = C.isValidTimeZone(tz) && tz ? tz : 'Europe/Saratov'
  const user = profile('Александр', zone)
  const family = group(user, { name: 'Наша семья', description: 'Общие задачи, бюджет и события' })
  const relatives = ['Анна', 'Миша'].map((n) => profile(n, zone))
  family.members.push(...relatives.map((u) => member(u)))
  const today = formatInTimeZone(new Date(), zone, 'yyyy-MM-dd')
  const day = (n) => new Date(Date.parse(today + 'T12:00Z') + n * 86400000).toISOString().slice(0, 10)
  const at = (n, time) => fromZonedTime(day(n) + 'T' + time + ':00', zone).toISOString()
  const personal = (title, ...steps) => task(user, { title, steps: steps.map((args) => step(...args)) })
  const tasks = [
    personal(
      'Разобрать кладовку',
      ['Нижние коробки', 90, true],
      ['Верхняя полка', 45],
      ['Вещи на отдачу', 40],
      ['Подписать коробки', 15],
    ),
    personal(
      'Сдать отчёт по проекту',
      ['Проверить цифры', 20],
      ['Добавить выводы', 15],
      ['Отправить команде', 5],
    ),
    personal('Забрать заказ'),
    task(user, {
      title: 'Купить продукты на неделю',
      groupId: family.id,
      description: 'Овощи, фрукты, крупы и молоко',
      deadline: at(0, '19:00'),
    }),
  ]
  tasks[0].deadline = at(0, '20:00')
  tasks[1].deadline = at(0, '21:30')
  const events = [
    [0, 'Урок английского', '17:00', '18:00', 'teal'],
    [2, 'Приём у врача', '09:00', '09:30', 'rose'],
    [6, 'Поход в кино', '18:30', '20:30', 'emerald'],
  ].map(([d, title, start, end, color]) =>
    record(user, { title, start: at(d, start), end: at(d, end), allDay: false, color }),
  )
  const transactions = [
    ['Зарплата', 99000],
    ['Жильё и ЖКХ', -6500],
    ['Продукты', -5850],
    ['Одежда', -4300],
    ['Здоровье', -2400],
    ['Спорт', -2200],
    ['Дом и быт', -1700],
    ['Транспорт', -950],
    ['Кафе и рестораны', -1280],
  ].map(([category, rub], i) =>
    record(user, {
      category,
      type: rub > 0 ? 'income' : 'expense',
      amount: Math.abs(rub) * 100,
      date: day(-Math.min((i * 3) % 11, Number(today.slice(8)) - 1)),
    }),
  )
  return {
    users: [user, ...relatives],
    active: user.id,
    groups: [family],
    tasks,
    events,
    transactions,
    notifications: [],
  }
}
// Pass the same commands as Prisma through a small adapter inside the per-book conditional write.
function stepStore(t) {
  const find = (key) => t.steps.find((s) => s.id === key)
  return {
    taskStep: {
      findMany: () => t.steps.filter((s) => s.startedAt),
      update: ({ where, data }) => Object.assign(find(where.id), data),
      create: ({ data }) => t.steps.push(step(data.title, data.minutes)),
      delete: ({ where }) => {
        t.steps = t.steps.filter((s) => s.id !== where.id)
      },
    },
  }
}
async function change(t, command) {
  t.steps = t.steps.map((s, position) => ({
    ...s,
    position,
    startedAt: s.startedAt ? new Date(s.startedAt) : null,
  }))
  await applyStepCommand(stepStore(t), t, command)
  t.steps = t.steps.map(({ id, title, minutes, done, elapsedMs, startedAt }) => ({
    id,
    title,
    minutes,
    done,
    elapsedMs,
    startedAt: startedAt?.toISOString() ?? null,
  }))
  const all = t.steps.length > 0 && t.steps.every((s) => s.done)
  if (all) t.status = 'done'
  else if (['add', 'start', 'reopen'].includes(command.action)) t.status = 'todo'
}
function deliver(db) {
  for (const t of db.tasks) {
    if (t.status === 'done' || !t.reminder?.nextFireAt || Date.parse(t.reminder.nextFireAt) > Date.now())
      continue
    const userId = t.assigneeId || t.createdById
    db.notifications.unshift({
      id: id(),
      userId,
      title: 'Напоминание',
      body: t.title,
      type: 'reminder',
      taskId: t.id,
      createdAt: stamp(),
      read: false,
    })
    schedule(t, db.users.find((u) => u.id === userId)?.timezone ?? 'UTC')
  }
}
export async function execute(db, method, path, query, body) {
  const [entity, key, action] = path.split('/')
  const get = method === 'GET',
    post = method === 'POST',
    patch = method === 'PATCH',
    remove = method === 'DELETE'
  const ok = { ok: true }
  const u = db.users.find((p) => p.id === db.active)
  if (path === 'session' && get) return { user: u ?? null }
  if (path === 'config' && get)
    return { auth: { yandex: false, demo: true }, features: { aiAnalysis: false } }
  if (path === 'auth/demo' && post) {
    const { name } = C.demoLoginSchema.parse(body)
    let person = name ? db.users.find((p) => p.name.toLowerCase() === name.toLowerCase()) : db.users[0]
    if (!person) {
      person = profile(name, db.users[0].timezone)
      db.users.push(person)
    }
    db.active = person.id
    return ok
  }
  if (path === 'auth/logout' && post) {
    db.active = null
    return ok
  }
  if (!u) throw new ApiError(401, 'Войдите в профиль')
  // В онлайн-демо нет сервера IMAP. Подключать личную почту к общему демо-профилю нельзя.
  if (path === 'mail' && get)
    return {
      disabled: 'demo',
      oauth: { yandex: false, mailru: false },
      appPasswords: false,
      ai: null,
      mailboxes: [],
    }
  deliver(db)
  const groups = db.groups.filter((g) => g.members.some((m) => m.userId === u.id))
  const allowed = (groupId) => {
    const g = groups.find((g) => g.id === groupId)
    if (!g) throw notFound('Группа не найдена')
    return g
  }
  const visible = (row) =>
    row.groupId ? groups.some((g) => g.id === row.groupId) : (row.createdById ?? row.userId) === u.id
  if (path === 'me' && patch) {
    Object.assign(u, C.meUpdateSchema.parse(body))
    for (const g of groups) g.members.find((m) => m.userId === u.id).name = u.name
    for (const t of db.tasks) if ((t.assigneeId ?? t.createdById) === u.id) schedule(t, u.timezone)
    return u
  }
  if (path === 'notifications' && get) return db.notifications.filter((n) => n.userId === u.id).slice(0, 100)
  if (path === 'notifications/read' && post) {
    const { all, ids } = C.notificationsMarkReadSchema.parse(body)
    for (const n of db.notifications) if (n.userId === u.id && (all || ids?.includes(n.id))) n.read = true
    return ok
  }
  if (entity === 'family') {
    if (!key && get) return groups
    if (!key && post) {
      const g = group(u, C.familyCreateSchema.parse(body))
      db.groups.push(g)
      return g
    }
    if (key === 'join' && post) {
      const { inviteCode } = C.familyJoinSchema.parse(body)
      const g = db.groups.find((g) => g.inviteCode === inviteCode)
      if (!g) throw notFound('Группа с таким кодом не найдена в этом блокноте')
      if (groups.includes(g)) throw badRequest('Вы уже в группе')
      g.members.push(member(u))
      return g
    }
    const g = allowed(key)
    if (post && action === 'leave') {
      if (g.ownerId === u.id) throw forbidden('Владелец не может покинуть группу')
      g.members = g.members.filter((m) => m.userId !== u.id)
      for (const t of db.tasks)
        if (t.groupId === key && t.assigneeId === u.id) {
          t.assigneeId = null
          t.assigneeName = null
        }
      return ok
    }
    if (g.ownerId !== u.id) throw forbidden()
    if (post && action === 'invite-code') {
      g.inviteCode = invite()
      return g
    }
    if (remove && !action) {
      db.groups = db.groups.filter((a) => a !== g)
      for (const name of ['tasks', 'events', 'transactions'])
        db[name] = db[name].filter((r) => r.groupId !== key)
      return ok
    }
  }
  if (entity === 'tasks') {
    if (!key && get) {
      const { scope, status } = C.taskListQuerySchema.parse(query)
      if (scope !== 'all' && scope !== 'personal') allowed(scope)
      return db.tasks
        .filter(
          (t) =>
            visible(t) &&
            (scope === 'all' || t.groupId === (scope === 'personal' ? null : scope)) &&
            (status === 'all' ||
              status === t.status ||
              (status === 'overdue' && t.status === 'todo' && Date.parse(t.deadline) < Date.now())),
        )
        .sort(
          (a, b) =>
            Number(a.status === 'done') - Number(b.status === 'done') ||
            (a.deadline || 'z').localeCompare(b.deadline || 'z') ||
            b.createdAt.localeCompare(a.createdAt),
        )
    }
    const create = !key && post
    const t = create
      ? task(u, C.taskCreateSchema.parse(body))
      : db.tasks.find((t) => t.id === key && visible(t))
    if (!t) throw notFound()
    if (get && !action) return t
    const previous = t.status
    if (create) db.tasks.unshift(t)
    else if (remove && !action) {
      db.tasks = db.tasks.filter((row) => row !== t)
      return ok
    } else if (post && action === 'steps') await change(t, C.stepCommandSchema.parse(body))
    else if (patch && !action) {
      const input = C.taskUpdateSchema.parse(body)
      Object.assign(t, input)
      if (!t.deadline && input.reminder === undefined && ['before', 'at_deadline'].includes(t.reminder?.type))
        t.reminder = null
      if (t.status === 'done') {
        for (const s of t.steps) if (s.startedAt) s.startedAt = new Date(s.startedAt)
        await pauseRunning(stepStore(t), t.id, new Date())
      }
    } else throw notFound()
    const g = t.groupId ? allowed(t.groupId) : null
    const assignee = g?.members.find((m) => m.userId === t.assigneeId)
    if (t.assigneeId && !assignee) throw badRequest('Выберите участника группы')
    t.assigneeName = assignee?.name ?? null
    t.updatedAt = stamp()
    if (previous !== t.status) t.completedAt = t.status === 'done' ? stamp() : null
    schedule(t, db.users.find((p) => p.id === (t.assigneeId ?? t.createdById))?.timezone ?? u.timezone)
    return t
  }
  if (path === 'budget/summary' || entity === 'events' || entity === 'transactions') {
    const money = entity !== 'events',
      collection = money ? 'transactions' : 'events'
    if (get) {
      const q = (money ? C.budgetQuerySchema : C.eventListQuerySchema).parse(query)
      if (q.groupId) allowed(q.groupId)
      const entries = db[collection].filter((r) => visible(r) && r.groupId === (q.groupId ?? null))
      if (!money)
        return entries
          .filter((e) => Date.parse(e.start) < Date.parse(q.to) && Date.parse(e.end) > Date.parse(q.from))
          .sort((a, b) => a.start.localeCompare(b.start))
      const rows = entries
        .filter((r) => r.date.startsWith(q.month))
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      return entity === 'budget' ? buildBudgetSummary(q.month, rows) : rows
    }
    if (entity === 'budget') throw notFound()
    const schema = money ? C.transactionCreateSchema : C.eventCreateSchema
    if (post && !key) {
      const input = schema.parse(body)
      if (input.groupId) allowed(input.groupId)
      const row = record(u, input)
      db[collection].unshift(row)
      return row
    }
    const row = db[collection].find((r) => r.id === key && visible(r))
    if (!row) throw notFound()
    if (remove) {
      db[collection] = db[collection].filter((r) => r !== row)
      return ok
    }
    if (patch) {
      const input = (money ? C.transactionUpdateSchema : C.eventUpdateSchema).parse(body)
      return Object.assign(row, schema.parse({ ...row, ...input }))
    }
  }
  throw notFound()
}
