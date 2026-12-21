import type {
  CalendarEventDTO,
  MailActionInput,
  MailContentDTO,
  MailDTO,
  MailPasswordInput,
  MailProvider,
  TaskDTO,
  TransactionDTO,
} from '@balance/contracts'
import { http } from '@/shared/api'

type Created = { event: CalendarEventDTO; task: TaskDTO; transaction: TransactionDTO }

export const mailApi = {
  list: () => http.get<MailDTO>('/mail'),
  authorize: (provider: MailProvider) => http.post<{ url: string }>(`/mail/${provider}/authorize`),
  connect: (input: MailPasswordInput) => http.post('/mail/password', input),
  scan: (id: string) => http.post(`/mail/${id}/scan`),
  disconnect: (id: string) => http.delete(`/mail/${id}`),
  toggle: (id: string, enabled: boolean) => http.post(`/mail/${id}/analysis`, { enabled }),
  open: (id: string, key: string) => http.get<MailContentDTO>(`/mail/${id}/messages/${key}`),
  analyze: (id: string, key: string) => http.post(`/mail/${id}/messages/${key}/analyze`),
  apply: <T extends MailActionInput>(id: string, key: string, action: T) =>
    http.post<Created[T['kind']]>(`/mail/${id}/messages/${key}/actions`, action),
}
