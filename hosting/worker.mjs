import { execute, freshBook } from './model.mjs'
import { ApiError } from '../apps/api/src/common/api-error.ts'
import assets from 'virtual:assets'

const json = (value, status = 200) =>
  Response.json(value, { status, headers: { 'Cache-Control': 'private, no-store' } })
async function api(request, db, url) {
  const owner = request.headers.get('oai-authenticated-user-id')
  if (!owner) return json({ error: 'Откройте блокнот в своём аккаунте ChatGPT.' }, 401)
  const method = request.method
  if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(method)) return json({ error: 'Недопустимый метод' }, 405)
  if (method !== 'GET') {
    const site = request.headers.get('Sec-Fetch-Site')
    const origin = request.headers.get('Origin')
    if ((site && site !== 'same-origin') || (!site && origin !== url.origin))
      return json({ error: 'Недопустимый источник' }, 403)
  }
  let input = {}
  if (method === 'POST' || method === 'PATCH') {
    if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json')
      return json({ error: 'Ожидается JSON' }, 415)
    const data = await request.text()
    if (data.length > 50000) return json({ error: 'Слишком большой запрос' }, 413)
    try {
      input = JSON.parse(data)
    } catch {
      return json({ error: 'Проверьте введённые данные' }, 400)
    }
  }
  const path = url.pathname.slice(5)
  const query = Object.fromEntries(url.searchParams)
  // A single conditional write commits a command. A concurrent change retries from the new revision.
  for (let attempt = 0; attempt < 5; attempt++) {
    const row = await db.prepare('SELECT revision, body FROM notebooks WHERE owner = ?').bind(owner).first()
    const book = row
      ? JSON.parse(row.body)
      : freshBook(request.headers.get('X-Balance-Timezone') || 'Europe/Saratov')
    const result = await execute(book, method, path, query, input)
    const body = JSON.stringify(book)
    if (body === row?.body) return json(result)
    if (body.length > 570000 && (!row || row.body.length < body.length))
      return json({ error: 'В блокноте закончилось место. Удалите ненужные записи.' }, 413)
    const write = row
      ? db
          .prepare('UPDATE notebooks SET body = ?, revision = revision + 1 WHERE owner = ? AND revision = ?')
          .bind(body, owner, row.revision)
      : db.prepare('INSERT OR IGNORE INTO notebooks (owner,body) VALUES (?,?)').bind(owner, body)
    if ((await write.run()).meta.changes === 1) return json(result)
  }
  return json({ error: 'Блокнот изменился в другой вкладке. Повторите действие.' }, 409)
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/')) {
      try {
        return await api(request, env.DB, url)
      } catch (e) {
        if (e instanceof ApiError) return json({ error: e.message }, e.status)
        if (e.name === 'ZodError') return json({ error: e.issues[0]?.message || 'Проверьте данные' }, 400)
        console.error('Notebook request failed', e.name)
        return json({ error: 'Не удалось получить данные. Повторите попытку.' }, 500)
      }
    }
    const key = assets[url.pathname] ? url.pathname : !url.pathname.includes('.') ? '/index.html' : null
    if (!key) return new Response('Не найдено', { status: 404 })
    const [mime, content, encoded] = assets[key]
    const payload = encoded ? Uint8Array.from(atob(content), (ch) => ch.charCodeAt(0)) : content
    return new Response(request.method === 'HEAD' ? null : payload, {
      headers: {
        'Content-Type': mime,
        'Cache-Control': key.startsWith('/assets/')
          ? 'private, max-age=31536000, immutable'
          : 'private, no-cache',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'same-origin',
      },
    })
  },
}
