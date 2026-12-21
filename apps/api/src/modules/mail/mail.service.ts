import { Injectable } from '@nestjs/common'
import type { Mailbox, MailInsight, User } from '@prisma/client'
import {
  MAIL_INTERVAL_MINUTES,
  mailErrorSchema,
  mailProviderSchema,
  type MailDTO,
  type MailboxDTO,
  type MailProvider,
} from '@balance/contracts'
import { ApiError, forbidden, notFound } from '../../common/api-error'
import type { AppConfig } from '../../config/app-config'
import { InjectConfig } from '../../config/inject-config'
import { PrismaService } from '../../prisma/prisma.service'
import { InboxService } from './inbox.service'
import {
  credentialsSchema,
  decrypt,
  encrypt,
  MailFailure,
  mailKey,
  snapshotSchema,
  type Credentials,
  type MailAddress,
  messageKey,
  unseal,
  insightSchema,
} from './mail-data'
import { MailOAuthService } from './mail-oauth.service'
import { syncInsights } from './insights'

const nextScan = () => new Date(Date.now() + MAIL_INTERVAL_MINUTES * 60_000)

@Injectable()
export class MailService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inbox: InboxService,
    private readonly oauth: MailOAuthService,
    @InjectConfig() private readonly config: AppConfig,
  ) {}

  async list(user: User): Promise<MailDTO> {
    const key = mailKey(this.config)
    const mail = this.config.mail
    const ai = this.config.ai
    const enabled = !!key && !user.isDemo
    const mailboxes = user.isDemo
      ? []
      : await this.prisma.mailbox.findMany({
          where: { userId: user.id },
          orderBy: { email: 'asc' },
          include: { insights: true },
        })
    return {
      disabled: user.isDemo
        ? 'demo'
        : !key || (!mail.yandex && !mail.mailru && !mail.appPasswords)
          ? 'config'
          : null,
      oauth: { yandex: enabled && !!mail.yandex, mailru: enabled && !!mail.mailru },
      appPasswords: enabled && mail.appPasswords,
      ai: enabled && ai ? { host: new URL(ai.url).hostname, model: ai.model, images: ai.images } : null,
      mailboxes: mailboxes.map((row) => this.toDTO(row, key)),
    }
  }

  private toDTO(row: Mailbox & { insights: MailInsight[] }, key: Buffer | null): MailboxDTO {
    const provider = mailProviderSchema.parse(row.provider)
    const authType = row.authType === 'password' ? 'password' : 'oauth'
    const available = authType === 'password' ? this.config.mail.appPasswords : this.config.mail[provider]
    let error = mailErrorSchema.nullable().parse(row.lastError)
    let messages: MailboxDTO['messages'] = []
    try {
      if (key) {
        const snapshot = decrypt(key, row, 'snapshot', snapshotSchema)
        const insights = new Map(row.insights.map((job) => [job.messageKey, job]))
        messages = snapshot.messages.map((message) => {
          const id = messageKey(snapshot, message.uid)
          const job = insights.get(id)
          return {
            ...message,
            key: id,
            analysis: job?.result ? unseal(key, row, `insight:${id}`, job.result, insightSchema) : null,
            status: !job ? 'idle' : job.runAfter ? 'pending' : job.attempts >= 3 ? 'failed' : 'ready',
          }
        })
      }
      if (!key || !available) error = 'config'
    } catch {
      error = 'config'
    }
    return {
      id: row.id,
      provider,
      email: row.email,
      authType,
      aiEnabled: row.aiEnabled,
      lastScannedAt: row.lastScannedAt.toISOString(),
      error,
      messages,
    }
  }

  assertConnectionAllowed(user: User, provider: MailProvider, type: Credentials['type']) {
    if (user.isDemo) throw forbidden('В демо-аккаунте нельзя подключить личную почту')
    const key = mailKey(this.config)
    const method = type === 'password' ? this.config.mail.appPasswords : this.config.mail[provider]
    if (!key || !method) throw new ApiError(503, 'Этот способ подключения не настроен на сервере')
    return key
  }

  async connect(user: User, address: MailAddress, credentials: Credentials) {
    const key = this.assertConnectionAllowed(user, address.provider, credentials.type)
    const owner = { userId: user.id, provider: address.provider, email: address.email }
    const snapshot = await this.inbox.scan(address, credentials)
    const data = {
      authType: credentials.type,
      credentials: encrypt(key, owner, 'credentials', credentials),
      snapshot: encrypt(key, owner, 'snapshot', snapshot),
      lastScannedAt: new Date(),
      lastError: null,
      scanUntil: null,
      nextScanAt: nextScan(),
    }
    await this.prisma.$transaction(async (tx) => {
      const where = { userId_provider_email: owner }
      const existing = await tx.mailbox.findUnique({ where })
      if (!existing) {
        await tx.mailbox.create({ data: { ...owner, ...data } })
        return
      }
      // Повторная авторизация того же адреса сохраняет сводки и настройки пользователя.
      const previous = decrypt(key, existing, 'snapshot', snapshotSchema)
      const saved = await tx.mailbox.update({ where, data })
      await syncInsights(tx, saved, previous, snapshot)
    })
  }

  async disconnect(userId: string, id: string) {
    const deleted = await this.prisma.mailbox.deleteMany({ where: { id, userId } })
    if (!deleted.count) throw notFound('Ящик не найден')
  }

  async scan(userId: string, id: string) {
    const row = await this.claim(userId, id)
    const where = { id, userId, scanUntil: row.scanUntil }
    try {
      const { key, previous, address } = this.context(row)
      const snapshot = await this.read(row, key, address, (auth) => this.inbox.scan(address, auth, previous))
      await this.prisma.$transaction(async (tx) => {
        const saved = await tx.mailbox.updateMany({
          where,
          data: {
            snapshot: encrypt(key, row, 'snapshot', snapshot),
            lastScannedAt: new Date(),
            lastError: null,
            scanUntil: null,
            nextScanAt: nextScan(),
          },
        })
        if (!saved.count) throw notFound('Подключение изменилось')
        const box = await tx.mailbox.findUniqueOrThrow({
          where: { id },
          select: { id: true, aiEnabled: true },
        })
        await syncInsights(tx, box, previous, snapshot)
      })
    } catch (e) {
      const reason = e instanceof MailFailure ? e.reason : 'unavailable'
      await this.prisma.mailbox.updateMany({
        where,
        data: { lastError: reason, scanUntil: null, nextScanAt: reason === 'access' ? null : nextScan() },
      })
      if (e instanceof ApiError) throw e
      throw new MailFailure(reason)
    }
  }

  async open(userId: string, id: string, messageId: string, withFiles = false) {
    const row = await this.claim(userId, id)
    try {
      const { key, previous, address } = this.context(row)
      const header = previous.messages.find((m) => messageKey(previous, m.uid) === messageId)
      if (!header) throw notFound('Письмо не найдено')
      const data = await this.read(row, key, address, (auth) =>
        this.inbox.open(address, auth, previous.uidValidity, header.uid, withFiles),
      )
      return { header, ...data }
    } finally {
      await this.prisma.mailbox.updateMany({
        where: { id, userId, scanUntil: row.scanUntil },
        data: { scanUntil: null },
      })
    }
  }

  private context(row: Mailbox) {
    const key = mailKey(this.config)
    if (!key) throw new MailFailure('config')
    return {
      key,
      previous: decrypt(key, row, 'snapshot', snapshotSchema),
      address: { provider: mailProviderSchema.parse(row.provider), email: row.email },
    }
  }

  private async claim(userId: string, id: string) {
    const now = new Date()
    const scanUntil = new Date(now.getTime() + 90_000)
    // Одинаковая блокировка для ручного запуска и планировщика. После сбоя процесса истечёт сама.
    const claimed = await this.prisma.mailbox.updateMany({
      where: { id, userId, OR: [{ scanUntil: null }, { scanUntil: { lte: now } }] },
      data: { scanUntil },
    })
    const where = { id, userId, scanUntil }
    if (!claimed.count) {
      const exists = await this.prisma.mailbox.count({ where: { id, userId } })
      if (!exists) throw notFound('Ящик не найден')
      throw new ApiError(409, 'Проверка уже идёт')
    }
    const row = await this.prisma.mailbox.findFirst({ where })
    if (!row) throw notFound('Ящик не найден')
    return row
  }

  private async read<T>(
    row: Mailbox,
    key: Buffer,
    address: MailAddress,
    request: (auth: Credentials) => Promise<T>,
  ) {
    const credentials = decrypt(key, row, 'credentials', credentialsSchema)
    if (credentials.type === 'password') {
      if (!this.config.mail.appPasswords) throw new MailFailure('config')
      return request(credentials)
    }
    if (!this.config.mail[address.provider]) throw new MailFailure('config')
    if (credentials.expiresAt > Date.now() + 60_000) {
      try {
        return await request(credentials)
      } catch (e) {
        if (!(e instanceof MailFailure && e.reason === 'access' && credentials.refreshToken)) throw e
      }
    }

    // Mail может заменить refresh token. Сохраняем новую пару даже при последующем сбое IMAP.
    const refreshed = await this.oauth.refresh(address.provider, credentials)
    const saved = await this.prisma.mailbox.updateMany({
      where: { id: row.id, scanUntil: row.scanUntil },
      data: { credentials: encrypt(key, row, 'credentials', refreshed) },
    })
    if (!saved.count) throw notFound('Подключение изменилось')
    return request(refreshed)
  }
}
