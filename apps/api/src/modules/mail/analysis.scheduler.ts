import { Injectable, Logger } from '@nestjs/common'
import { Interval } from '@nestjs/schedule'
import { ApiError } from '../../common/api-error'
import type { AppConfig } from '../../config/app-config'
import { InjectConfig } from '../../config/inject-config'
import { PrismaService } from '../../prisma/prisma.service'
import { analyzeMessage, prepareMessage } from './mail-analysis'
import { encrypt, insightSchema, mailKey, unseal } from './mail-data'
import { MailService } from './mail.service'

@Injectable()
export class AnalysisScheduler {
  private readonly logger = new Logger(AnalysisScheduler.name)
  private running = false

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    @InjectConfig() private readonly config: AppConfig,
  ) {}

  @Interval('mail-analysis', 5_000)
  async tick() {
    const key = mailKey(this.config)
    const ai = this.config.ai
    if (this.running || !ai || !key) return
    this.running = true
    try {
      const job = await this.prisma.mailInsight.findFirst({
        where: { runAfter: { lte: new Date() }, mailbox: { user: { isDemo: false } } },
        orderBy: [{ runAfter: 'asc' }, { id: 'asc' }],
        include: {
          mailbox: {
            select: { userId: true, email: true, provider: true, user: { select: { timezone: true } } },
          },
        },
      })
      if (!job) return
      const { id, mailbox, mailboxId, messageKey, attempts } = job
      // После перезапуска зависшее задание снова станет доступно.
      const runAfter = new Date(Date.now() + 4 * 60_000)
      const claimed = await this.prisma.mailInsight.updateMany({
        where: { id, runAfter: job.runAfter },
        data: { runAfter },
      })
      if (!claimed.count) return
      const where = { id, runAfter }
      try {
        const message = await this.mail.open(mailbox.userId, mailboxId, messageKey, true)
        const input = await prepareMessage(message, ai.images, mailbox.user.timezone)
        // Пока загружались файлы, пользователь мог отключить анализ или удалить ящик.
        if (!(await this.prisma.mailInsight.count({ where }))) return
        const insight = await analyzeMessage(ai, id, input)
        // Пока runAfter задан, подтверждение действий заблокировано. Повторный разбор сохраняет отметки.
        if (job.result) {
          const previous = unseal(key, mailbox, `insight:${messageKey}`, job.result, insightSchema)
          if (previous.applied) insight.applied = previous.applied
        }
        await this.prisma.mailInsight.updateMany({
          where,
          data: { result: encrypt(key, mailbox, `insight:${messageKey}`, insight), runAfter: null },
        })
      } catch (e) {
        const busy = e instanceof ApiError && e.status === 409
        const retry = attempts + (busy ? 0 : 1)
        await this.prisma.mailInsight.updateMany({
          where,
          data: {
            attempts: retry,
            runAfter: retry >= 3 ? null : new Date(Date.now() + (busy ? 5000 : retry * 60_000)),
          },
        })
      }
    } catch {
      this.logger.error('Не удалось обработать очередь анализа почты')
    } finally {
      this.running = false
    }
  }
}
