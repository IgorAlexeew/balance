import { Injectable } from '@nestjs/common'
import type { mailActionSchema } from '@balance/contracts'
import type { User } from '@prisma/client'
import type { z } from 'zod'
import { ApiError, forbidden, notFound } from '../../common/api-error'
import type { AppConfig } from '../../config/app-config'
import { InjectConfig } from '../../config/inject-config'
import { PrismaService } from '../../prisma/prisma.service'
import { EventsService } from '../events/events.service'
import { TasksService } from '../tasks/tasks.service'
import { TransactionsService } from '../transactions/transactions.service'
import { encrypt, insightSchema, mailKey, unseal } from './mail-data'

@Injectable()
export class MailActionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tasks: TasksService,
    private readonly events: EventsService,
    private readonly transactions: TransactionsService,
    @InjectConfig() private readonly config: AppConfig,
  ) {}

  async apply(user: User, mailboxId: string, messageKey: string, action: z.output<typeof mailActionSchema>) {
    if (user.isDemo) throw forbidden('Из примера нельзя создавать записи')
    const key = mailKey(this.config)
    if (!key) throw new ApiError(503, 'Почта не настроена')
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.mailInsight.findFirst({
        where: { mailboxId, messageKey, mailbox: { userId: user.id } },
        include: { mailbox: { select: { userId: true, email: true, provider: true } } },
      })
      if (!row?.result) throw notFound('Письмо или сводка не найдены')
      if (row.runAfter) throw new ApiError(409, 'Дождитесь окончания анализа письма')
      const field = `insight:${messageKey}` as const
      const insight = unseal(key, row.mailbox, field, row.result, insightSchema)
      if (insight.applied?.includes(action.kind))
        throw new ApiError(409, 'Запись из этого письма уже добавлена')
      if (!insight.suggestions?.some((s) => s.kind === action.kind && s.id === action.id)) {
        throw new ApiError(409, 'Предложение изменилось. Откройте письмо заново')
      }

      // Сохраняем отметку и отредактированную запись атомарно. Участники группы видят только поля формы.
      insight.applied = [...(insight.applied ?? []), action.kind]
      const claimed = await tx.mailInsight.updateMany({
        where: { id: row.id, result: row.result, runAfter: null },
        data: { result: encrypt(key, row.mailbox, field, insight) },
      })
      if (!claimed.count) throw new ApiError(409, 'Письмо изменилось. Откройте его заново')
      switch (action.kind) {
        case 'task':
          return this.tasks.create(user.id, action.input, tx)
        case 'event':
          return this.events.create(user.id, action.input, tx)
        case 'transaction':
          return this.transactions.create(user.id, action.input, tx)
      }
    })
  }
}
