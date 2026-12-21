import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { mailAnalysisSchema, mailMessageSchema, type MailError, type MailProvider } from '@balance/contracts'
import { z } from 'zod'
import type { AppConfig } from '../../config/app-config'

export class MailFailure extends Error {
  constructor(readonly reason: MailError) {
    super(reason)
  }
}

export const credentialsSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('password'), password: z.string() }),
  z.object({
    type: z.literal('oauth'),
    accessToken: z.string(),
    refreshToken: z.string().nullable(),
    expiresAt: z.number(),
  }),
])
export type Credentials = z.infer<typeof credentialsSchema>
export type OAuthTokens = Extract<Credentials, { type: 'oauth' }>

export const snapshotSchema = z.object({
  uidValidity: z.string(),
  messages: z.array(mailMessageSchema),
})
export type Snapshot = z.infer<typeof snapshotSchema>
export const insightSchema = mailAnalysisSchema.extend({
  warnings: z.array(z.string()),
  applied: z.array(z.enum(['task', 'event', 'transaction'])).optional(),
})
export type Insight = z.infer<typeof insightSchema>

export function messageKey(snapshot: Snapshot, uid: number) {
  return `${snapshot.uidValidity}-${uid}`
}
export interface MailAddress {
  provider: MailProvider
  email: string
}

type Owner = { userId: string; provider: string; email: string }
type Field = 'credentials' | 'snapshot' | `insight:${string}`

function context(owner: Owner, field: Field) {
  return Buffer.from(JSON.stringify([owner.userId, owner.provider, owner.email, field]))
}

export function encrypt(key: Buffer, owner: Owner, field: Field, value: Credentials | Snapshot | Insight) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(context(owner, field))
  const data = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64')
}

export function decrypt<T>(
  key: Buffer,
  row: Owner & Record<'credentials' | 'snapshot', string>,
  field: 'credentials' | 'snapshot',
  schema: z.ZodType<T>,
): T {
  return unseal(key, row, field, row[field], schema)
}

export function unseal<T>(key: Buffer, row: Owner, field: Field, encrypted: string, schema: z.ZodType<T>): T {
  try {
    const data = Buffer.from(encrypted, 'base64')
    const cipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12))
    cipher.setAuthTag(data.subarray(12, 28))
    cipher.setAAD(context(row, field))
    const plain = Buffer.concat([cipher.update(data.subarray(28)), cipher.final()])
    return schema.parse(JSON.parse(plain.toString('utf8')))
  } catch {
    throw new MailFailure('config')
  }
}

export function mailKey(config: AppConfig) {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(config.appOrigin).hostname)
  return config.secureCookies || (config.env !== 'production' && local) ? config.mail.key : null
}
