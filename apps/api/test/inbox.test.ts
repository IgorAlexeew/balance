import { Duplex, Readable } from 'node:stream'
import { ImapFlow } from 'imapflow'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { InboxService, readInbox } from '../src/modules/mail/inbox.service'
import { readMessage } from '../src/modules/mail/read-message'

function client() {
  const imap = new ImapFlow({
    host: 'localhost',
    port: 993,
    auth: { user: 'test', pass: 'fixture' },
    logger: false,
  })
  const folder = {
    path: 'INBOX',
    delimiter: '/',
    flags: new Set<string>(),
    uidValidity: 8n,
    uidNext: 150,
    exists: 110,
  }
  const open = vi.spyOn(imap, 'mailboxOpen').mockResolvedValue(folder)
  const fetch = vi.spyOn(imap, 'fetchAll')
  return { imap, folder, open, fetch }
}

afterEach(() => vi.restoreAllMocks())

describe('Чтение входящих', () => {
  it('отправляет Яндексу XOAUTH2 одной строкой, даже когда сервер объявляет только PLAIN', async () => {
    const sent: string[] = []
    const socket = Object.assign(
      new Duplex({
        read() {},
        write(bytes, _encoding, done) {
          const line = bytes.toString().trim()
          sent.push(line)
          const [tag, command] = line.split(' ')
          if (command === 'CAPABILITY') {
            this.push('* CAPABILITY IMAP4rev1 AUTH=PLAIN UIDPLUS\r\n' + tag + ' OK ready\r\n')
          } else {
            this.push(tag + ' NO [AUTHENTICATIONFAILED] test\r\n')
          }
          done()
        },
      }),
      { setTimeout: vi.fn() },
    )
    const connect = ImapFlow.prototype.connect
    vi.spyOn(ImapFlow.prototype, 'connect').mockImplementation(function (this: ImapFlow) {
      this.options.transport = {
        connect(_options, onConnect) {
          setImmediate(() => {
            onConnect()
            socket.push('* OK ready\r\n')
          })
          return socket
        },
      }
      return connect.call(this)
    })
    await expect(
      new InboxService().scan(
        { provider: 'yandex', email: 'test@yandex.ru' },
        { type: 'oauth', accessToken: 'example', refreshToken: null, expiresAt: Date.now() + 60_000 },
      ),
    ).rejects.toMatchObject({ reason: 'access' })
    const payload = Buffer.from('user=test@yandex.ru\x01auth=Bearer example\x01\x01').toString('base64')
    expect(sent[1]).toBe('2 AUTHENTICATE XOAUTH2 ' + payload)
  })

  it('подключается к фиксированному хосту по TLS и закрывает клиент при отказе IMAP', async () => {
    const connect = vi
      .spyOn(ImapFlow.prototype, 'connect')
      .mockRejectedValue(Object.assign(new Error('private'), { authenticationFailed: true }))
    const close = vi.spyOn(ImapFlow.prototype, 'close')
    await expect(
      new InboxService().scan(
        { provider: 'mailru', email: 'name@mail.ru' },
        {
          type: 'oauth',
          accessToken: 'access',
          refreshToken: null,
          expiresAt: Date.now() + 600_000,
        },
      ),
    ).rejects.toMatchObject({ reason: 'access' })
    expect(connect.mock.instances[0]).toMatchObject({
      options: {
        host: 'imap.mail.ru',
        port: 993,
        secure: true,
        logger: false,
        auth: { user: 'name@mail.ru', accessToken: 'access' },
        tls: { rejectUnauthorized: true },
      },
    })
    expect(close).toHaveBeenCalled()
  })

  it('открывает только INBOX в режиме чтения, получает новые заголовки по UID, обновляет флаги', async () => {
    const { imap, open, fetch, folder } = client()
    const old = {
      seq: 110,
      uid: 120,
      envelope: { subject: 'Извещение', from: [{ name: 'Школа', address: 'school@test.ru' }] },
      internalDate: new Date(0),
    }
    fetch.mockResolvedValueOnce([
      old,
      { seq: 109, uid: 119 },
      { seq: 108, uid: 118, flags: new Set(['\\Deleted']) },
    ])
    const snapshot = await readInbox(imap)
    expect(open).toHaveBeenCalledWith('INBOX', { readOnly: true })
    expect(fetch).toHaveBeenCalledWith('11:110', {
      uid: true,
      flags: true,
      envelope: true,
      internalDate: true,
    })
    expect(snapshot.messages.map((m) => m.uid)).toEqual([120, 119])
    expect(snapshot.messages[0]).toMatchObject({ sender: 'Школа', subject: 'Извещение', unread: true })
    fetch
      .mockResolvedValueOnce([
        { seq: 1, uid: 120, flags: new Set(['\\Seen']) },
        { seq: 2, uid: 121 },
      ])
      .mockResolvedValueOnce([{ seq: 2, uid: 121, envelope: { subject: 'Новое' } }])
    const next = await readInbox(imap, snapshot)
    expect(fetch.mock.calls[2]![0]).toEqual([121])
    expect(fetch.mock.calls[2]![2]).toEqual({ uid: true })
    expect(next.messages.map((m) => m.uid)).toEqual([121, 120])
    expect(next.messages[1]).toMatchObject({ unread: false, sender: 'Школа' })
    folder.uidValidity = 9n
    fetch.mockResolvedValueOnce([{ seq: 1, uid: 120, envelope: { subject: 'Замена' } }])
    expect((await readInbox(imap, next)).messages[0]?.subject).toBe('Замена')
    folder.exists = 0
    expect((await readInbox(imap, next)).messages).toEqual([])
    expect(fetch).toHaveBeenCalledTimes(4)
  })

  it('берёт HTML-версию, если обычный текст пуст', async () => {
    const { imap } = client()
    vi.spyOn(imap, 'fetchOne').mockResolvedValue({
      seq: 1,
      uid: 22,
      bodyStructure: {
        type: 'multipart/alternative',
        childNodes: [
          { type: 'text/plain', part: '1' },
          { type: 'text/html', part: '2' },
        ],
      },
    })
    vi.spyOn(imap, 'download').mockImplementation(async (_uid, part) => ({
      content: Readable.from([Buffer.from(part === '1' ? '    ' : '<p>Заявка на ремонт</p>')]),
      meta: {},
    }))
    const result = await readMessage(imap, '8', 22, false)
    expect(result.content.body).toBe('Заявка на ремонт')
    expect(result.content.attachments).toHaveLength(0)
  })

  it('читает встроенное приглашение календаря без имени файла только при анализе', async () => {
    const { imap } = client()
    vi.spyOn(imap, 'fetchOne').mockResolvedValue({
      seq: 1,
      uid: 22,
      bodyStructure: {
        type: 'multipart/alternative',
        childNodes: [
          { type: 'text/plain', part: '1' },
          { type: 'text/calendar', part: '2', disposition: 'inline' },
        ],
      },
    })
    const invite = 'BEGIN:VCALENDAR\nDTSTART:20261222T120000Z\nEND:VCALENDAR'
    const download = vi.spyOn(imap, 'download').mockImplementation(async (_uid, part) => ({
      content: Readable.from([Buffer.from(part === '1' ? 'Приглашение' : invite)]),
      meta: {},
    }))
    const original = await readMessage(imap, '8', 22, false)
    expect(original.content.attachments).toMatchObject([{ name: 'Приглашение.ics' }])
    expect(download).toHaveBeenCalledTimes(1)
    const result = await readMessage(imap, '8', 22, true)
    expect(result.files[0]?.data.toString()).toBe(invite)
  })

  it('не откроет письмо с тем же UID после смены UIDVALIDITY', async () => {
    const { imap } = client()
    const read = vi.spyOn(imap, 'fetchOne')
    await expect(readMessage(imap, '7', 22, true)).rejects.toMatchObject({ status: 404 })
    expect(read).not.toHaveBeenCalled()
  })

  it('удаляет активный HTML, читает вложения только для анализа и сообщает о пропущенных файлах', async () => {
    const { imap } = client()
    vi.spyOn(imap, 'fetchOne').mockResolvedValue({
      seq: 5,
      uid: 22,
      bodyStructure: {
        type: 'multipart/mixed',
        childNodes: [
          { type: 'text/html', part: '1' },
          {
            type: 'text/plain',
            part: '2',
            disposition: 'attachment',
            dispositionParameters: { filename: 'invoice.txt' },
          },
          {
            type: 'application/octet-stream',
            part: '3',
            disposition: 'attachment',
            dispositionParameters: { filename: 'script.exe' },
          },
          { type: 'application/pdf', part: '4', disposition: 'attachment', size: 15_000_000 },
        ],
      },
    })
    const html =
      '<head><style>body{}</style></head><p>Заявка &amp; документы</p><script>hidden</script><img src="https://tracking.invalid/">'
    const download = vi.spyOn(imap, 'download').mockImplementation(async (_uid, part) => ({
      content: Readable.from([Buffer.from(part === '1' ? html : '200 рублей')]),
      meta: {},
    }))
    const { content, files } = await readMessage(imap, '8', 22, false)
    expect(content.body).toBe('Заявка & документы')
    expect(content.attachments).toHaveLength(3)
    expect(files).toEqual([])
    expect(download).toHaveBeenCalledTimes(1)
    const result = await readMessage(imap, '8', 22, true)
    expect(result.files[0]?.name).toBe('invoice.txt')
    expect(result.files[0]?.data.toString()).toBe('200 рублей')
    expect(result.warnings).toHaveLength(2)
    expect(download.mock.calls.map((c) => c[1])).toEqual(['1', '1', '2'])
  })
})
