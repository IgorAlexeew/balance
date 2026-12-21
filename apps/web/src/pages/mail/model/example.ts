import type { MailboxDTO, MailContentDTO, MailEntryDTO } from '@balance/contracts'

// Пример открывается только по кнопке в демо-аккаунте. Все тексты вымышлены.
const examples = [
  {
    sender: 'Студия керамики',
    address: 'studio@example.org',
    subject: 'Изменилось время мастер-класса',
    unread: true,
    receivedAt: '2026-12-21T11:24:00.000Z',
    analysis: {
      priority: 'urgent',
      summary: 'Занятие 22 декабря перенесли с 15:00 на 16:00.',
      action: 'Подтвердите новое время.',
      deadline: '21 декабря до 18:00',
      evidence: 'Ждём ответ 21 декабря до 18:00.',
      suggestions: [
        {
          id: 'example-event',
          kind: 'event',
          title: 'Мастер-класс по керамике',
          start: '2026-12-22T16:00',
          end: null,
          quote: 'Мастер-класс по керамике 22 декабря начнётся в 16:00 вместо 15:00.',
        },
        {
          id: 'example-task',
          kind: 'task',
          title: 'Подтвердить новое время мастер-класса',
          due: '2026-12-21T18:00',
          quote: 'Ждём ответ 21 декабря до 18:00.',
        },
      ],
      warnings: [],
    },
    body: 'Добрый день!\n\nМастер-класс по керамике 22 декабря начнётся в 16:00 вместо 15:00. Адрес студии прежний.\n\nНапишите, подходит ли вам новое время. Ждём ответ 21 декабря до 18:00.\n\nДо встречи в мастерской!',
  },
  {
    sender: 'Школа иностранных языков',
    address: 'school@example.org',
    subject: 'Расписание после каникул',
    unread: false,
    receivedAt: '2026-12-21T07:11:00.000Z',
    analysis: {
      priority: 'important',
      summary: 'С января занятия будут проходить по средам в 17:00. Расписание есть во вложении.',
      action: null,
      deadline: null,
      evidence: 'Среда, 17:00 — английский язык',
      warnings: [],
    },
    body: 'Здравствуйте!\n\nПосле каникул мы меняем расписание. В приложении вы найдёте дни и время занятий на январь.\n\nС уважением, администрация школы.',
    file: 'Расписание на январь.pdf',
  },
  {
    sender: 'Кофейня «Апрель»',
    address: 'check@example.org',
    subject: 'Чек за завтрак',
    unread: false,
    receivedAt: '2026-12-21T06:08:00.000Z',
    analysis: {
      priority: 'important',
      summary: 'Завтрак в кофейне оплачен. Сумма чека — 680 ₽.',
      action: null,
      deadline: null,
      evidence: 'Оплачено 680 ₽.',
      suggestions: [
        {
          id: 'example-expense',
          kind: 'transaction',
          title: 'Завтрак в кофейне «Апрель»',
          type: 'expense',
          amount: 68000,
          category: 'Кафе и рестораны',
          date: '2026-12-21',
          quote: '21 декабря 2026 г. Кофе и сырники. Оплачено 680 ₽.',
        },
      ],
      warnings: [],
    },
    body: 'Спасибо, что заглянули к нам!\n\n21 декабря 2026 г.\nКофе и сырники. Оплачено 680 ₽.\n\nДо встречи!',
  },
  {
    sender: 'Книжный магазин',
    address: 'books@example.org',
    subject: 'Новинки декабря',
    unread: true,
    receivedAt: '2026-12-20T13:07:00.000Z',
    analysis: {
      priority: 'routine',
      summary: 'Подборка новых книг к праздникам.',
      action: null,
      deadline: null,
      evidence: null,
      warnings: [],
    },
    body: 'Загляните в подборку новых книг к зимним праздникам. В декабре на полках появились новые сказки и семейные истории.',
  },
] satisfies (Pick<MailEntryDTO, 'sender' | 'address' | 'subject' | 'unread' | 'receivedAt' | 'analysis'> & {
  body: string
  file?: string
})[]

export const exampleBox: MailboxDTO = {
  id: 'preview',
  email: 'reader@example.org',
  provider: 'yandex',
  authType: 'oauth',
  error: null,
  lastScannedAt: examples[0]!.receivedAt,
  aiEnabled: false,
  messages: examples.map(({ sender, address, subject, unread, receivedAt, analysis }, i) => ({
    sender,
    address,
    subject,
    unread,
    receivedAt,
    analysis,
    uid: i + 1,
    key: 'example-' + i,
    status: 'ready',
  })),
}

export function exampleLetter(uid: number): MailContentDTO {
  const { body, file } = examples[uid - 1]!
  return { body, truncated: false, attachments: file ? [{ name: file, size: null }] : [] }
}
