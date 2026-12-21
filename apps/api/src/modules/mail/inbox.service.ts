import { Injectable } from '@nestjs/common'
import { ImapFlow, type FetchMessageObject } from 'imapflow'
import { MAIL_LIMIT, type MailMessageDTO } from '@balance/contracts'
import { ApiError } from '../../common/api-error'
import { readMessage } from './read-message'
import { MailFailure, type Credentials, type MailAddress, type Snapshot } from './mail-data'

const hosts = { yandex: 'imap.yandex.ru', mailru: 'imap.mail.ru' }

// Яндекс принимает AUTHENTICATE XOAUTH2 с токеном в той же строке, даже если
// CAPABILITY не содержит XOAUTH2 и SASL-IR. ImapFlow проверяет TLS сразу после
// получения CAPABILITY, до выбора механизма входа. Для остальных клиентов ничего не меняем.
// https://yandex.ru/support/yandex-360/business/mail/ru/web/security/oauth.html
class YandexOAuthClient extends ImapFlow {
  override async upgradeToSTARTTLS() {
    const secure = await super.upgradeToSTARTTLS()
    if (secure) {
      this.capabilities.set('AUTH=XOAUTH2', true)
      this.capabilities.set('SASL-IR', true)
    }
    return secure
  }
}

function clean(value?: string) {
  return (value ?? '')
    .replace(/[\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 512)
}

function messageHeader(message: FetchMessageObject): MailMessageDTO {
  const from = message.envelope?.from?.[0]
  const date = message.internalDate
  return {
    uid: message.uid,
    sender: clean(from?.name),
    address: clean(from?.address),
    subject: clean(message.envelope?.subject),
    receivedAt: date instanceof Date && Number.isFinite(date.getTime()) ? date.toISOString() : null,
    unread: !message.flags?.has('\\Seen'),
  }
}

/** Запрашиваем флаги текущего окна. Заголовки уже известных UID повторно не загружаем. */
export async function readInbox(client: ImapFlow, previous?: Snapshot): Promise<Snapshot> {
  const folder = await client.mailboxOpen('INBOX', { readOnly: true })
  const uidValidity = folder.uidValidity.toString()
  if (!folder.exists) return { uidValidity, messages: [] }

  const cached = new Map<number, MailMessageDTO>()
  if (previous?.uidValidity === uidValidity) {
    for (const message of previous.messages) cached.set(message.uid, message)
  }
  const range = `${Math.max(1, folder.exists - MAIL_LIMIT + 1)}:${folder.exists}`
  const headers = { uid: true, flags: true, envelope: true, internalDate: true }
  const items = await client.fetchAll(range, cached.size ? { uid: true, flags: true } : headers)
  const messages = new Map<number, MailMessageDTO>()
  const missing: number[] = []
  for (const item of items) {
    if (item.flags?.has('\\Deleted')) continue
    const saved = cached.get(item.uid)
    if (saved) messages.set(item.uid, { ...saved, unread: !item.flags?.has('\\Seen') })
    else if (!cached.size) messages.set(item.uid, messageHeader(item))
    else missing.push(item.uid)
  }
  if (missing.length) {
    for (const item of await client.fetchAll(missing, headers, { uid: true })) {
      if (!item.flags?.has('\\Deleted')) messages.set(item.uid, messageHeader(item))
    }
  }
  return { uidValidity, messages: [...messages.values()].sort((a, b) => b.uid - a.uid) }
}

@Injectable()
export class InboxService {
  scan(address: MailAddress, credentials: Credentials, previous?: Snapshot) {
    return this.withClient(address, credentials, (client) => readInbox(client, previous))
  }

  open(address: MailAddress, credentials: Credentials, uidValidity: string, uid: number, withFiles: boolean) {
    return this.withClient(address, credentials, (client) => readMessage(client, uidValidity, uid, withFiles))
  }

  private async withClient<T>(
    address: MailAddress,
    credentials: Credentials,
    read: (client: ImapFlow) => Promise<T>,
  ) {
    const Client =
      address.provider === 'yandex' && credentials.type === 'oauth' ? YandexOAuthClient : ImapFlow
    const client = new Client({
      host: hosts[address.provider],
      port: 993,
      secure: true,
      tls: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
      auth: {
        user: address.email,
        ...(credentials.type === 'oauth'
          ? { accessToken: credentials.accessToken }
          : { pass: credentials.password }),
      },
      logger: false,
      disableAutoIdle: true,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      maxResponseSize: 2 * 1024 * 1024,
      maxResponseTokens: 50_000,
    })
    client.on('error', () => client.close())
    const timeout = setTimeout(() => client.close(), 30_000)
    try {
      await client.connect()
      const result = await read(client)
      await client.logout().catch(() => client.close())
      return result
    } catch (e) {
      if (e instanceof ApiError) throw e
      const denied = e instanceof Error && 'authenticationFailed' in e && e.authenticationFailed
      throw new MailFailure(denied ? 'access' : 'unavailable')
    } finally {
      clearTimeout(timeout)
      client.close()
    }
  }
}
