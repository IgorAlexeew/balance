import { Injectable } from '@nestjs/common'
import { MAIL_INITIAL_ANALYSIS_COUNT } from '@balance/contracts'
import type { Mailbox, Prisma } from '@prisma/client'
import { ApiError, notFound } from '../../common/api-error'
import type { AppConfig } from '../../config/app-config'
import { InjectConfig } from '../../config/inject-config'
import { PrismaService } from '../../prisma/prisma.service'
import { decrypt, mailKey, messageKey, snapshotSchema, type Snapshot } from './mail-data'

async function enqueue(tx: Prisma.TransactionClient, mailboxId: string, keys: string[]) {
  if (!keys.length) return
  const existing = await tx.mailInsight.findMany({ where: { mailboxId }, select: { messageKey: true } })
  const known = new Set(existing.map((row) => row.messageKey))
  const data = keys
    .filter((id) => !known.has(id))
    .map((messageKey) => ({ mailboxId, messageKey, runAfter: new Date() }))
  if (data.length) await tx.mailInsight.createMany({ data })
}

/** Меняем очередь в той же транзакции, что и снимок. Удалённые письма уходят вместе со сводками. */
export async function syncInsights(
  tx: Prisma.TransactionClient,
  box: Pick<Mailbox, 'id' | 'aiEnabled'>,
  previous: Snapshot,
  snapshot: Snapshot,
) {
  const keys = snapshot.messages.map((message) => messageKey(snapshot, message.uid))
  await tx.mailInsight.deleteMany({ where: { mailboxId: box.id, messageKey: { notIn: keys } } })
  if (!box.aiEnabled) return

  // Удаление недавнего письма может вернуть в окно более старое. Оно не считается новым.
  const newest = previous.uidValidity === snapshot.uidValidity ? (previous.messages[0]?.uid ?? 0) : null
  const count =
    newest === null ? MAIL_INITIAL_ANALYSIS_COUNT : snapshot.messages.filter((m) => m.uid > newest).length
  await enqueue(tx, box.id, keys.slice(0, count))
}

@Injectable()
export class InsightsService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectConfig() private readonly config: AppConfig,
  ) {}

  async setEnabled(userId: string, id: string, enabled: boolean) {
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.mailbox.findUnique({ where: { id, userId } })
      if (!row) throw notFound('Ящик не найден')
      await tx.mailbox.update({ where: { id, userId }, data: { aiEnabled: enabled } })
      if (!enabled) {
        await tx.mailInsight.deleteMany({ where: { mailboxId: id, runAfter: { not: null }, result: null } })
        await tx.mailInsight.updateMany({
          where: { mailboxId: id, runAfter: { not: null } },
          data: { runAfter: null },
        })
        return
      }
      const snapshot = this.snapshot(row)
      await enqueue(
        tx,
        id,
        snapshot.messages.slice(0, MAIL_INITIAL_ANALYSIS_COUNT).map((m) => messageKey(snapshot, m.uid)),
      )
    })
  }

  async analyzeOne(userId: string, id: string, messageId: string) {
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.mailbox.findUnique({ where: { id, userId } })
      if (!row) throw notFound('Ящик не найден')
      const snapshot = this.snapshot(row)
      if (!snapshot.messages.some((m) => messageKey(snapshot, m.uid) === messageId))
        throw notFound('Письмо не найдено')
      const where = { mailboxId: id, messageKey: messageId }
      const existing = await tx.mailInsight.findUnique({ where: { mailboxId_messageKey: where } })
      if (existing?.runAfter) return
      const data = { attempts: 0, runAfter: new Date() }
      if (existing) await tx.mailInsight.update({ where: { id: existing.id }, data })
      else await tx.mailInsight.create({ data: { ...where, ...data } })
    })
  }

  private snapshot(row: Mailbox) {
    const key = mailKey(this.config)
    if (!key || !this.config.ai) throw new ApiError(503, 'Анализ почты не настроен')
    try {
      return decrypt(key, row, 'snapshot', snapshotSchema)
    } catch {
      throw new ApiError(503, 'Не удалось прочитать данные ящика')
    }
  }
}
