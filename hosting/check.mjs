import assert from 'node:assert/strict'
import { localDb } from './local-db.mjs'
import worker from './dist/server/index.js'
const env = { DB: localDb() }
const origin = 'https://balance.test'
function call(path, method = 'GET', body, owner = 'first', override = {}) {
  const headers = {
    origin,
    'content-type': 'application/json',
    'oai-authenticated-user-id': owner,
    ...override,
  }
  return worker.fetch(new Request(origin + path, { method, headers, body: JSON.stringify(body) }), env)
}
const execute = async (...args) => {
  const response = await call(...args)
  const data = await response.json()
  assert.equal(response.status, 200, args[0] + ' ' + JSON.stringify(data).slice(0, 90))
  return data
}
const html = await (await call('/tasks')).text()
assert.match(html, /id="root"/)
assert.match(html, /name="color-scheme" content="light only"/)
assert.match(html, /rel="manifest" href="\/manifest.webmanifest"/)
const manifest = await call('/manifest.webmanifest')
assert.match(manifest.headers.get('content-type') ?? '', /^application\/manifest\+json/)
const app = await manifest.json()
assert.equal(app.start_url, '/')
assert.equal(app.display, 'standalone')
const theme = html.match(/name="theme-color" content="([^"]+)"/)?.[1]
assert.equal(theme, app.theme_color.toLowerCase())
const icons = [...app.icons]
for (const [, sizes, src] of html.matchAll(
  /rel="(?:icon|apple-touch-icon)"[^>]*sizes="(\d+x\d+)" href="([^"]+\.png)"/g,
)) {
  icons.push({ src, sizes, type: 'image/png' })
}
assert.ok(app.icons.some(({ purpose }) => purpose?.split(' ').includes('maskable')))
assert.deepEqual(
  icons
    .filter(({ type }) => type === 'image/png')
    .map((icon) => icon.sizes)
    .sort(),
  ['180x180', '192x192', '32x32', '512x512'],
)
for (const { src, type, sizes } of icons) {
  const icon = await call(src)
  assert.equal(icon.status, 200, src)
  assert.equal(icon.headers.get('content-type'), type, src)
  if (type === 'image/png') {
    const header = new DataView(await icon.arrayBuffer())
    assert.equal(`${header.getUint32(16)}x${header.getUint32(20)}`, sizes, src)
  }
}

for (const [, url] of html.matchAll(/(?:src|href)="(\/[^"]+)"/g))
  assert.equal((await call(url)).status, 200, url)
assert.equal((await call('/api/session', 'GET', undefined, '')).status, 401)
assert.equal(
  (await call('/api/tasks', 'POST', { title: 'Нет' }, 'first', { origin: 'https://else.test' })).status,
  403,
)
const tasks = '/api/tasks'
const mail = await execute('/api/mail')
assert.equal(mail.disabled, 'demo')
assert.deepEqual(mail.mailboxes, [])
assert.equal(mail.appPasswords, false)
assert.deepEqual(mail.oauth, { yandex: false, mailru: false })
assert.equal(mail.ai, null)
const all = await execute(tasks)
assert.equal(all[0].title, 'Разобрать кладовку')
const t = await execute(tasks, 'POST', {
  title: 'Наши планы',
  steps: [
    { title: 'Проверить', minutes: 1 },
    { title: 'Записать', minutes: 2 },
  ],
})
const url = tasks + '/' + t.id + '/steps'
assert.deepEqual(await execute(tasks + '/' + t.id), t)
assert.equal((await call(tasks + '/' + t.id, 'GET', undefined, 'second')).status, 404)
const [a, b] = t.steps
const step = (action, id) => execute(url, 'POST', { id, action })
assert.ok((await step('start', a.id)).steps[0].startedAt)
assert.equal((await step('start', b.id)).steps[0].startedAt, null)
assert.equal((await step('pause', b.id)).steps[1].startedAt, null)
await step('finish', a.id)
assert.equal((await step('finish', b.id)).status, 'done')
assert.equal((await step('reopen', b.id)).status, 'todo')
assert.equal((await call(url, 'POST', { action: 'reset', id: b.id }, 'second')).status, 404)
assert.equal(
  (await call(tasks, 'POST', { title: 'нет', steps: [{ title: 'нет', minutes: -1 }] })).status,
  400,
)
const group = await execute('/api/family', 'POST', { name: 'Выходные' })
await execute(tasks, 'POST', { groupId: group.id, title: 'Вместе' })
await execute('/api/auth/logout', 'POST', {})
assert.equal((await execute('/api/session')).user, null)
await execute('/api/auth/demo', 'POST', { name: 'Катя' })
assert.equal((await execute(tasks)).length, 0)
assert.equal((await call(tasks + '?scope=' + group.id)).status, 404)
await execute('/api/family/join', 'POST', { inviteCode: group.inviteCode })
assert.equal((await execute(tasks + '?scope=' + group.id))[0].title, 'Вместе')
assert.equal((await call('/api/family/' + group.id, 'DELETE')).status, 403)
const money = '/api/transactions'
const item = await execute(money, 'POST', {
  category: 'Книги',
  date: '2026-03-26',
  type: 'expense',
  amount: 23745,
})
const month = () => execute('/api/budget/summary?month=2026-03')
assert.equal((await month()).balance, -23745)
await execute(money + '/' + item.id, 'PATCH', { amount: 20000 })
assert.equal((await month()).balance, -20000)
await execute(money + '/' + item.id, 'DELETE')
assert.equal((await month()).balance, 0)
const e = await execute('/api/events', 'POST', {
  title: 'Встреча',
  start: '2026-12-10T12:00:00Z',
  end: '2026-12-10T14:00:00Z',
})
assert.equal((await execute('/api/events?from=2026-12-01T00:00:00Z&to=2027-01-01T00:00:00Z'))[0].id, e.id)
await execute('/api/events/' + e.id, 'DELETE')
await Promise.all(['Один', 'Два', 'Три'].map((title) => execute(tasks, 'POST', { title })))
assert.equal((await execute(tasks)).length, 3)
console.log(
  'OK: assets, identity isolation, task timers, shared profiles, budget, calendar, concurrent writes',
)
