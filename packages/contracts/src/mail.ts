import { z } from 'zod'
import { isoDateTimeSchema, localDateSchema, requiredText } from './common.js'
import { eventCreateSchema } from './event.js'
import { taskCreateSchema } from './task.js'
import { transactionCreateSchema } from './transaction.js'

export const MAIL_LIMIT = 100
export const MAIL_INTERVAL_MINUTES = 2
export const MAIL_INITIAL_ANALYSIS_COUNT = 10
export const mailProviderSchema = z.enum(['yandex', 'mailru'])
export type MailProvider = z.infer<typeof mailProviderSchema>

export const mailPasswordSchema = z.object({
  provider: mailProviderSchema,
  email: z.string().trim().toLowerCase().max(254).pipe(z.email('Укажите полный адрес почты')),
  password: z
    .string()
    .trim()
    .min(1, 'Введите пароль приложения')
    .max(256)
    .regex(/^[^\r\n\0]+$/),
})
export type MailPasswordInput = z.infer<typeof mailPasswordSchema>

export const mailMessageSchema = z.object({
  uid: z.number().int().positive(),
  sender: z.string(),
  address: z.string(),
  subject: z.string(),
  receivedAt: z.iso.datetime().nullable(),
  unread: z.boolean(),
})
export type MailMessageDTO = z.infer<typeof mailMessageSchema>

// Дата без времени означает весь день. При наличии времени сервер передаёт точный момент.
const when = z.union([localDateSchema, isoDateTimeSchema])
const proposal = {
  id: z.uuid(),
  title: requiredText(200, 'Название'),
  quote: requiredText(350, 'Цитата'),
}
export const mailSuggestionSchema = z.discriminatedUnion('kind', [
  z.object({ ...proposal, kind: z.literal('task'), due: when.nullable() }),
  z.object({ ...proposal, kind: z.literal('event'), start: when, end: when.nullable() }),
  z.object({
    ...proposal,
    kind: z.literal('transaction'),
    ...transactionCreateSchema.pick({ type: true, amount: true, category: true }).shape,
    date: localDateSchema.nullable(),
  }),
])
export type MailSuggestion = z.infer<typeof mailSuggestionSchema>

// Пользователь отправляет отредактированную форму. Правила те же, что и при ручном создании.
export const mailActionSchema = z.discriminatedUnion('kind', [
  z.object({ id: z.uuid(), kind: z.literal('task'), input: taskCreateSchema }),
  z.object({ id: z.uuid(), kind: z.literal('event'), input: eventCreateSchema }),
  z.object({ id: z.uuid(), kind: z.literal('transaction'), input: transactionCreateSchema }),
])
export type MailActionInput = z.input<typeof mailActionSchema>

export const mailAnalysisSchema = z.object({
  priority: z.enum(['urgent', 'important', 'review', 'routine']),
  summary: z.string().trim().min(1).max(700),
  action: z.string().trim().min(1).max(300).nullable(),
  deadline: z.string().trim().min(1).max(100).nullable(),
  evidence: z.string().trim().min(1).max(350).nullable(),
  suggestions: z.array(mailSuggestionSchema).max(3).optional(),
})
export type MailAnalysis = z.infer<typeof mailAnalysisSchema>

export interface MailEntryDTO extends MailMessageDTO {
  key: string
  analysis: (MailAnalysis & { warnings: string[]; applied?: MailSuggestion['kind'][] }) | null
  status: 'pending' | 'failed' | 'ready' | 'idle'
}

export interface MailContentDTO {
  body: string
  truncated: boolean
  attachments: { name: string; size: number | null }[]
}

export const mailAnalysisSettings = z.object({ enabled: z.boolean() })

export const mailErrorSchema = z.enum(['access', 'unavailable', 'config'])
export type MailError = z.infer<typeof mailErrorSchema>

export interface MailboxDTO {
  id: string
  provider: MailProvider
  email: string
  authType: 'oauth' | 'password'
  aiEnabled: boolean
  lastScannedAt: string
  error: MailError | null
  messages: MailEntryDTO[]
}

export interface MailDTO {
  disabled: 'demo' | 'config' | null
  oauth: Record<MailProvider, boolean>
  appPasswords: boolean
  ai: { host: string; model: string; images: boolean } | null
  mailboxes: MailboxDTO[]
}
