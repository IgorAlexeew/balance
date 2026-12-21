import { Module } from '@nestjs/common'
import { EventsModule } from '../events/events.module'
import { TasksModule } from '../tasks/tasks.module'
import { TransactionsModule } from '../transactions/transactions.module'
import { AnalysisScheduler } from './analysis.scheduler'
import { InsightsService } from './insights'
import { InboxService } from './inbox.service'
import { MailActionsService } from './mail-actions.service'
import { MailOAuthService } from './mail-oauth.service'
import { MailController } from './mail.controller'
import { MailScheduler } from './mail.scheduler'
import { MailService } from './mail.service'

@Module({
  imports: [TasksModule, EventsModule, TransactionsModule],
  controllers: [MailController],
  providers: [
    MailService,
    InboxService,
    MailOAuthService,
    MailScheduler,
    InsightsService,
    AnalysisScheduler,
    MailActionsService,
  ],
})
export class MailModule {}
