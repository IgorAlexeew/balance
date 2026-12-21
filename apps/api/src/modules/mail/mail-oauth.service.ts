import { createHash, randomBytes } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import type { MailProvider } from '@balance/contracts'
import { z } from 'zod'
import type { AppConfig } from '../../config/app-config'
import { InjectConfig } from '../../config/inject-config'
import { PrismaService } from '../../prisma/prisma.service'
import { MailFailure, type OAuthTokens } from './mail-data'

const endpoints = {
  yandex: {
    authorize: 'https://oauth.yandex.ru/authorize',
    token: 'https://oauth.yandex.ru/token',
    profile: 'https://login.yandex.ru/info?format=json',
    scope: 'login:email mail:imap_ro',
  },
  mailru: {
    authorize: 'https://o2.mail.ru/login',
    token: 'https://o2.mail.ru/api/v1/oidc/token/issue',
    profile: 'https://o2.mail.ru/api/v1/oidc/userinfo',
    scope: 'openid email mail.imap offline_access',
  },
}

const tokenSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1).optional(),
  expires_in: z.coerce.number().int().positive(),
  scope: z.string().optional(),
})

function digest(value: string) {
  return createHash('sha256').update(value).digest('base64url')
}

@Injectable()
export class MailOAuthService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectConfig() private readonly config: AppConfig,
  ) {}

  private redirectUri(provider: MailProvider) {
    return `${this.config.appUrl}/api/mail/${provider}/callback`
  }

  async start(provider: MailProvider, session: string) {
    const client = this.config.mail[provider]
    if (!client) throw new MailFailure('config')
    const state = randomBytes(32).toString('base64url')
    const verifier = randomBytes(32).toString('base64url')
    await this.prisma.session.update({
      where: { tokenHash: session },
      data: {
        mailStateHash: digest(provider + ':' + state),
        mailVerifier: verifier,
        mailExpiresAt: new Date(Date.now() + 10 * 60_000),
      },
    })
    const url = new URL(endpoints[provider].authorize)
    url.search = new URLSearchParams({
      response_type: 'code',
      client_id: client.clientId,
      redirect_uri: this.redirectUri(provider),
      scope: endpoints[provider].scope,
      ...(provider === 'yandex' ? { force_confirm: 'yes' } : { prompt: 'consent' }),
      state,
      code_challenge_method: 'S256',
      code_challenge: digest(verifier),
    }).toString()
    return { url: url.toString() }
  }

  async consumeState(provider: MailProvider, session: string, state: unknown) {
    if (typeof state !== 'string' || state.length !== 43) return null
    const where = {
      tokenHash: session,
      mailStateHash: digest(provider + ':' + state),
      mailExpiresAt: { gt: new Date() },
    }
    const pending = await this.prisma.session.findFirst({ where, select: { mailVerifier: true } })
    if (!pending?.mailVerifier) return null
    const claimed = await this.prisma.session.updateMany({
      where,
      data: { mailStateHash: null, mailVerifier: null, mailExpiresAt: null },
    })
    return claimed.count === 1 ? pending.mailVerifier : null
  }

  async exchange(provider: MailProvider, code: string, verifier: string) {
    const credentials = await this.tokens(provider, {
      grant_type: 'authorization_code',
      code,
      code_verifier: verifier,
      ...(provider === 'mailru' ? { redirect_uri: this.redirectUri(provider) } : {}),
    })
    const scheme = provider === 'yandex' ? 'OAuth' : 'Bearer'
    const response = await fetch(endpoints[provider].profile, {
      headers: { Authorization: `${scheme} ${credentials.accessToken}` },
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) throw new MailFailure('access')
    const profile = z
      .object({ email: z.string().optional(), default_email: z.string().optional() })
      .parse(await response.json())
    const email = z
      .email()
      .max(254)
      .toLowerCase()
      .parse(provider === 'yandex' ? profile.default_email : profile.email)
    return { credentials, email }
  }

  async refresh(provider: MailProvider, tokens: OAuthTokens) {
    if (!tokens.refreshToken) throw new MailFailure('access')
    return this.tokens(provider, { grant_type: 'refresh_token', refresh_token: tokens.refreshToken })
  }

  private async tokens(provider: MailProvider, params: Record<string, string>): Promise<OAuthTokens> {
    const client = this.config.mail[provider]
    if (!client) throw new MailFailure('config')
    const response = await fetch(endpoints[provider].token, {
      method: 'POST',
      body: new URLSearchParams({
        client_id: client.clientId,
        client_secret: client.clientSecret,
        ...params,
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) {
      const error = z.object({ error: z.string() }).safeParse(await response.json().catch(() => null))
      if (error.success && error.data.error === 'invalid_grant') throw new MailFailure('access')
      if (
        error.success &&
        ['invalid_client', 'invalid_scope', 'unauthorized_client'].includes(error.data.error)
      ) {
        throw new MailFailure('config')
      }
      throw new MailFailure('unavailable')
    }
    const result = tokenSchema.parse(await response.json())
    const required = provider === 'yandex' ? 'mail:imap_ro' : 'mail.imap'
    if (result.scope !== undefined && !result.scope.split(/\s+/).includes(required))
      throw new MailFailure('access')
    return {
      type: 'oauth',
      accessToken: result.access_token,
      refreshToken: result.refresh_token ?? params.refresh_token ?? null,
      expiresAt: Date.now() + result.expires_in * 1000,
    }
  }
}
