import { Injectable, Logger } from '@nestjs/common'
import { Interval } from '@nestjs/schedule'
import type { AppConfig } from '../../config/app-config'
import { InjectConfig } from '../../config/inject-config'
import { PrismaService } from '../../prisma/prisma.service'
import { mailKey } from './mail-data'
import { MailService } from './mail.service'

@Injectable()
export class MailScheduler {
  private readonly logger = new Logger(MailScheduler.name)
  private running = false

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    @InjectConfig() private readonly config: AppConfig,
  ) {}

  @Interval('mail', 15_000)
  async tick() {
    if (this.running || !mailKey(this.config)) return
    this.running = true
    try {
      const now = new Date()
      const due = await this.prisma.mailbox.findMany({
        where: { nextScanAt: { lte: now }, OR: [{ scanUntil: null }, { scanUntil: { lte: now } }] },
        orderBy: { nextScanAt: 'asc' },
        select: { id: true, userId: true },
        take: 4,
      })
      // Ошибка одного ящика сохраняется в его статусе и не останавливает остальные.
      await Promise.allSettled(due.map(({ userId, id }) => this.mail.scan(userId, id)))
    } catch {
      this.logger.error('Не удалось запустить проверку почты')
    } finally {
      this.running = false
    }
  }
}
