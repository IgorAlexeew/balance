import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import type { User } from '@prisma/client'
import type { Response } from 'express'
import type { z } from 'zod'
import {
  mailActionSchema,
  mailAnalysisSettings,
  mailPasswordSchema,
  mailProviderSchema,
  type MailPasswordInput,
  type MailProvider,
} from '@balance/contracts'
import { ApiError } from '../../common/api-error'
import { CurrentUser, Public } from '../../common/decorators'
import type { AppRequest } from '../../common/request'
import { UserThrottlerGuard } from '../../common/user-throttler.guard'
import { ZodPipe } from '../../common/zod.pipe'
import type { AppConfig } from '../../config/app-config'
import { InjectConfig } from '../../config/inject-config'
import { MailFailure } from './mail-data'
import { InsightsService } from './insights'
import { MailActionsService } from './mail-actions.service'
import { MailOAuthService } from './mail-oauth.service'
import { MailService } from './mail.service'

function reportFailure(error: unknown): never {
  if (error instanceof ApiError) throw error
  if (error instanceof MailFailure) {
    if (error.reason === 'access')
      throw new ApiError(422, 'Проверьте доступ по IMAP и подключите ящик заново')
    if (error.reason === 'config') throw new ApiError(503, 'Проверьте настройки почты на сервере')
  }
  throw new ApiError(502, 'Не удалось проверить почту. Повторите попытку позже')
}

@Controller('mail')
@UseGuards(UserThrottlerGuard)
export class MailController {
  constructor(
    private readonly mail: MailService,
    private readonly insights: InsightsService,
    private readonly actions: MailActionsService,
    private readonly oauth: MailOAuthService,
    @InjectConfig() private readonly config: AppConfig,
  ) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  list(@CurrentUser() user: User) {
    return this.mail.list(user)
  }

  @Post(':provider/authorize')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  start(
    @CurrentUser() user: User,
    @Req() req: AppRequest,
    @Param('provider', new ZodPipe(mailProviderSchema)) provider: MailProvider,
  ) {
    this.mail.assertConnectionAllowed(user, provider, 'oauth')
    return this.oauth.start(provider, req.sessionTokenHash!)
  }

  // Даже при истёкшей сессии возвращаем браузер в приложение без кода и state в URL.
  @Public()
  @Get(':provider/callback')
  async callback(
    @Req() req: AppRequest,
    @Res() res: Response,
    @Param('provider', new ZodPipe(mailProviderSchema)) provider: MailProvider,
  ) {
    res.set('Cache-Control', 'no-store')
    const finish = (status: string) => res.redirect(`${this.config.appUrl}/mail?connection=${status}`)
    if (!req.user || req.user.isDemo || !req.sessionTokenHash) return finish('expired')
    try {
      const verifier = await this.oauth.consumeState(provider, req.sessionTokenHash, req.query.state)
      if (!verifier) return finish('expired')
      if (req.query.error === 'invalid_scope') return finish('scope')
      if (req.query.error || typeof req.query.code !== 'string' || !req.query.code) return finish('denied')
      this.mail.assertConnectionAllowed(req.user, provider, 'oauth')
      const { email, credentials } = await this.oauth.exchange(provider, req.query.code, verifier)
      await this.mail.connect(req.user, { provider, email }, credentials)
      return finish('connected')
    } catch (e) {
      return finish(e instanceof MailFailure ? e.reason : 'unavailable')
    }
  }

  @Post('password')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async password(@CurrentUser() user: User, @Body(new ZodPipe(mailPasswordSchema)) input: MailPasswordInput) {
    const { provider, email, password } = input
    await this.mail.connect(user, { provider, email }, { type: 'password', password }).catch(reportFailure)
    return { ok: true }
  }

  @Post(':id/scan')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async scan(@CurrentUser() user: User, @Param('id') id: string) {
    await this.mail.scan(user.id, id).catch(reportFailure)
    return { ok: true }
  }

  @Delete(':id')
  async disconnect(@CurrentUser() user: User, @Param('id') id: string) {
    await this.mail.disconnect(user.id, id)
    return { ok: true }
  }

  @Get(':id/messages/:key')
  @Header('Cache-Control', 'private, no-store')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async message(@CurrentUser() user: User, @Param('id') id: string, @Param('key') key: string) {
    const message = await this.mail.open(user.id, id, key).catch(reportFailure)
    return message.content
  }

  @Post(':id/analysis')
  @HttpCode(200)
  async analysis(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body(new ZodPipe(mailAnalysisSettings)) settings: { enabled: boolean },
  ) {
    await this.insights.setEnabled(user.id, id, settings.enabled)
    return { ok: true }
  }

  @Post(':id/messages/:key/actions')
  @Header('Cache-Control', 'private, no-store')
  apply(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Param('key') key: string,
    @Body(new ZodPipe(mailActionSchema)) action: z.output<typeof mailActionSchema>,
  ) {
    return this.actions.apply(user, id, key, action)
  }

  @Post(':id/messages/:key/analyze')
  @HttpCode(202)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async analyzeOne(@CurrentUser() user: User, @Param('id') id: string, @Param('key') key: string) {
    await this.insights.analyzeOne(user.id, id, key)
    return { ok: true }
  }
}
