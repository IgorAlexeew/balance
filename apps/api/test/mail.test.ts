import { createHash, randomBytes } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { MailProvider } from '@balance/contracts'
import { loadConfig } from '../src/config/app-config'
import { InboxService } from '../src/modules/mail/inbox.service'
import { credentialsSchema, decrypt, MailFailure, type Snapshot } from '../src/modules/mail/mail-data'
import { MailScheduler } from '../src/modules/mail/mail.scheduler'
import { clientFor, createGroup, createUser, http, ORIGIN, sessionCookie, testApp } from './helpers'
import { db } from './setup'

const mail = {
  key: randomBytes(32),
  yandex: { clientId: 'yandex-id', clientSecret: 'yandex-secret' },
  mailru: { clientId: 'mail-id', clientSecret: 'mail-secret' },
  appPasswords: true,
}
const input = { provider: 'mailru', email: 'person@mail.ru', password: 'app-password' }
const snapshot: Snapshot = {
  uidValidity: '678',
  messages: [
    {
      uid: 3,
      subject: 'Личное письмо',
      sender: 'Иван',
      address: 'ivan@example.net',
      receivedAt: '2026-01-21T12:00:00.000Z',
      unread: true,
    },
  ],
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

async function setup() {
  const app = await testApp({ mail })
  const user = await createUser('Olga')
  const client = await clientFor(app, user.id)
  const scan = vi.spyOn(app.get(InboxService), 'scan').mockResolvedValue(snapshot)
  return { app, user, client, scan }
}

async function start(provider: MailProvider) {
  const fixture = await setup()
  const { user, app } = fixture
  const cookie = await sessionCookie(user.id)
  const res = await http(app)
    .post('/api/mail/' + provider + '/authorize')
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({})
    .expect(200)
  const url = new URL(res.body.url)
  function callback(query: Record<string, string> = { code: 'code' }, session = cookie, service = provider) {
    return http(app)
      .get('/api/mail/' + service + '/callback')
      .set('Cookie', session)
      .query({ state: url.searchParams.get('state'), ...query })
      .expect(302)
  }
  return { ...fixture, url, callback, cookie }
}

describe('Подключение почты', () => {
  it('требует приватную сессию, разрешённый Origin и включённый способ подключения', async () => {
    const { app, user, client, scan } = await setup()
    await http(app).get('/api/mail').expect(401)
    await http(app)
      .post('/api/mail/mailru/authorize')
      .set('Cookie', await sessionCookie(user.id))
      .set('Origin', 'https://other.example')
      .send({})
      .expect(403)
    expect((await client.post('/mail/other/authorize')).status).toBe(400)
    expect((await client.post('/mail/password', { ...input, email: 'invalid' })).status).toBe(400)
    await db.user.update({ where: { id: user.id }, data: { isDemo: true } })
    expect((await client.get('/mail')).body.disabled).toBe('demo')
    expect((await client.post('/mail/password', input)).status).toBe(403)
    expect((await client.post('/mail/yandex/authorize')).status).toBe(403)
    const disabled = await clientFor(await testApp(), (await createUser('Alex')).id)
    expect((await disabled.get('/mail')).body.disabled).toBe('config')
    expect((await disabled.post('/mail/password', input)).status).toBe(503)
    expect((await disabled.post('/mail/yandex/authorize')).status).toBe(503)
    expect(scan).not.toHaveBeenCalled()
  })

  it('отклоняет короткий ключ и отключает подключения по HTTP в production', async () => {
    expect(() => loadConfig({ DATABASE_URL: 'file:x', MAIL_ENCRYPTION_KEY: '123' })).toThrow(
      /MAIL_ENCRYPTION_KEY/,
    )
    const app = await testApp({ mail, env: 'production' })
    const user = await createUser('Alex')
    expect((await (await clientFor(app, user.id)).get('/mail')).body.disabled).toBe('config')
  })

  it.each(['mailru', 'yandex'] as const)(
    'обменивает одноразовый код с PKCE и читает %s',
    async (provider) => {
      const { url, callback, scan, client } = await start(provider)
      const isMail = provider === 'mailru'
      const email = isMail ? 'me@mail.ru' : 'me@yandex.ru'
      const callbackUrl = ORIGIN + '/api/mail/' + provider + '/callback'
      expect(url.origin).toBe(isMail ? 'https://o2.mail.ru' : 'https://oauth.yandex.ru')
      expect(url.searchParams.get('redirect_uri')).toBe(callbackUrl)
      expect(url.searchParams.get('scope')).toBe(
        isMail ? 'openid email mail.imap offline_access' : 'login:email mail:imap_ro',
      )
      expect(url.searchParams.get('code_challenge_method')).toBe('S256')
      expect(url.searchParams.has('client_secret')).toBe(false)
      const fetch = vi
        .fn()
        .mockResolvedValueOnce(
          Response.json({ access_token: 'a-token', refresh_token: 'r-token', expires_in: 3600 }),
        )
        .mockResolvedValueOnce(Response.json(isMail ? { email } : { default_email: email }))
      vi.stubGlobal('fetch', fetch)

      expect((await callback()).headers.location).toBe(ORIGIN + '/mail?connection=connected')
      const body = fetch.mock.calls[0]![1].body as URLSearchParams
      const challenge = createHash('sha256').update(body.get('code_verifier')!).digest('base64url')
      expect(challenge).toBe(url.searchParams.get('code_challenge'))
      expect(body.get('client_secret')).toBe(mail[provider].clientSecret)
      if (isMail) expect(body.get('redirect_uri')).toBe(callbackUrl)
      expect(fetch.mock.calls[1]![1].headers.Authorization).toBe(isMail ? 'Bearer a-token' : 'OAuth a-token')
      expect(scan).toHaveBeenCalledWith(
        { provider, email },
        expect.objectContaining({ accessToken: 'a-token' }),
      )
      const result = await client.get('/mail')
      expect(result.body.mailboxes[0]).toMatchObject({ provider, email, messages: snapshot.messages })
      expect(JSON.stringify(result.body)).not.toMatch(/secret|a-token|r-token|credentials/)
      const row = await db.mailbox.findFirstOrThrow()
      expect(JSON.stringify(row)).not.toMatch(/Личное письмо|a-token|r-token|ivan@example/)
      expect((await callback()).headers.location).toContain('connection=expired')
      expect(fetch).toHaveBeenCalledTimes(2)
    },
  )

  it('проверяет сессию, провайдера, срок и state до обмена кода', async () => {
    const { app, user, cookie, callback } = await start('mailru')
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    expect((await callback({ code: 'code', state: 'x'.repeat(43) })).headers.location).toContain('expired')
    expect((await callback(undefined, await sessionCookie(user.id))).headers.location).toContain('expired')
    expect((await callback(undefined, cookie, 'yandex')).headers.location).toContain('expired')
    await db.session.updateMany({ data: { mailExpiresAt: new Date(0) } })
    expect((await callback()).headers.location).toContain('expired')
    await http(app)
      .get('/api/mail/yandex/callback?code=private')
      .expect(302)
      .expect('location', ORIGIN + '/mail?connection=expired')
    expect(fetch).not.toHaveBeenCalled()
    expect(await db.mailbox.count()).toBe(0)
  })

  it('обрабатывает отказ в доступе, не показывает текст провайдера', async () => {
    const { callback } = await start('mailru')
    const result = await callback({ error: 'invalid_scope', error_description: 'private' })
    expect(result.headers.location).toBe(ORIGIN + '/mail?connection=scope')
    expect((await callback()).headers.location).toContain('expired')
  })

  it('при одновременных callback обменивает код один раз', async () => {
    const { callback } = await start('mailru')
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ access_token: 'a', refresh_token: 'r', expires_in: 3600 }))
      .mockResolvedValueOnce(Response.json({ email: input.email }))
    vi.stubGlobal('fetch', fetch)
    const replies = await Promise.all([callback(), callback()])
    expect(replies.map((res) => res.headers.location).sort()).toEqual([
      ORIGIN + '/mail?connection=connected',
      ORIGIN + '/mail?connection=expired',
    ])
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it('отклоняет OAuth-токен без права на чтение IMAP', async () => {
    const { callback, scan } = await start('yandex')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        Response.json({
          access_token: 'a',
          refresh_token: 'r',
          expires_in: 3600,
          scope: 'login:email',
        }),
      ),
    )
    expect((await callback()).headers.location).toBe(ORIGIN + '/mail?connection=access')
    expect(scan).not.toHaveBeenCalled()
  })
})

describe('Ящики и проверки', () => {
  it('не отдаёт данные члену семьи и удаляет секреты вместе с ящиком', async () => {
    const { app, client, user } = await setup()
    const other = await createUser('Bob')
    await createGroup(user.id, [other.id])
    const outsider = await clientFor(app, other.id)
    expect((await client.post('/mail/password', input)).status).toBe(200)
    expect((await client.post('/mail/password', { ...input, email: 'Person@Mail.ru' })).status).toBe(200)
    const rows = await db.mailbox.findMany()
    expect(rows).toHaveLength(1)
    expect(JSON.stringify(rows)).not.toContain(input.password)
    const path = '/mail/' + rows[0]!.id
    const list = await http(app)
      .get('/api/mail')
      .set('Cookie', await sessionCookie(user.id))
      .expect(200)
    expect(list.headers['cache-control']).toContain('no-store')
    expect(list.body.mailboxes[0]).toMatchObject({
      email: input.email,
      authType: 'password',
      messages: snapshot.messages,
    })
    expect((await outsider.get('/mail')).body.mailboxes).toEqual([])
    expect((await outsider.post(path + '/scan')).status).toBe(404)
    expect((await outsider.del(path)).status).toBe(404)
    expect((await client.del(path)).status).toBe(200)
    expect(await db.mailbox.count()).toBe(0)
  })

  it('не сохраняет непроверенный пароль и не возвращает ошибку IMAP с секретами', async () => {
    const { client, scan } = await setup()
    scan.mockRejectedValueOnce(new Error(input.password))
    const result = await client.post('/mail/password', input)
    expect(result.status).toBe(502)
    expect(JSON.stringify(result.body)).not.toContain(input.password)
    expect(await db.mailbox.count()).toBe(0)
  })

  it('сохраняет обновлённую пару при обрыве, при отзыве останавливает опрос', async () => {
    const { callback, scan, app, client } = await start('mailru')
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ access_token: 'first', refresh_token: 'old', expires_in: 1 }))
      .mockResolvedValueOnce(Response.json({ email: input.email }))
      .mockResolvedValueOnce(
        Response.json({ access_token: 'second', refresh_token: 'new', expires_in: 3600 }),
      )
      .mockResolvedValueOnce(Response.json({ error: 'invalid_grant' }, { status: 400 }))
    vi.stubGlobal('fetch', fetch)
    await callback()
    scan.mockRejectedValueOnce(new MailFailure('unavailable'))
    const scheduler = app.get(MailScheduler)
    await db.mailbox.updateMany({ data: { nextScanAt: new Date(0) } })
    await scheduler.tick()
    const row = await db.mailbox.findFirstOrThrow()
    expect(row.lastError).toBe('unavailable')
    expect(decrypt(mail.key, row, 'credentials', credentialsSchema)).toMatchObject({
      accessToken: 'second',
      refreshToken: 'new',
    })
    expect((await client.get('/mail')).body.mailboxes[0].messages).toMatchObject([
      { ...snapshot.messages[0], key: '678-3', status: 'idle', analysis: null },
    ])
    scan.mockRejectedValueOnce(new MailFailure('access'))
    expect((await client.post('/mail/' + row.id + '/scan')).status).toBe(422)
    expect(fetch.mock.calls[3]![1].body.get('refresh_token')).toBe('new')
    expect(await db.mailbox.findFirst()).toMatchObject({ nextScanAt: null, lastError: 'access' })
    await scheduler.tick()
    expect(scan).toHaveBeenCalledTimes(3)
  })

  it('не дублирует фоновый запрос и не восстанавливает отключённый ящик после него', async () => {
    const { app, client, scan } = await setup()
    await client.post('/mail/password', input)
    const row = await db.mailbox.findFirstOrThrow()
    await db.mailbox.updateMany({ data: { nextScanAt: new Date(0) } })
    let finish!: (data: Snapshot) => void
    scan.mockReturnValueOnce(
      new Promise<Snapshot>((resolve) => {
        finish = resolve
      }),
    )
    const tick = app.get(MailScheduler).tick()
    await vi.waitFor(() => expect(scan).toHaveBeenCalledTimes(2))
    expect((await client.post('/mail/' + row.id + '/scan')).status).toBe(409)
    expect((await client.del('/mail/' + row.id)).status).toBe(200)
    finish(snapshot)
    await tick
    expect(await db.mailbox.count()).toBe(0)
  })
})
