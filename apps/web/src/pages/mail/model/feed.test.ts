import { describe, expect, it } from 'vitest'
import type { MailboxDTO, MailEntryDTO } from '@balance/contracts'
import { feedItems, highlights } from './feed'

const regular: MailEntryDTO = {
  key: '17-4',
  uid: 4,
  sender: 'Кафе',
  address: 'contact@example.org',
  receivedAt: '2026-09-10T12:00:00.000Z',
  subject: 'Летнее меню',
  unread: true,
  status: 'ready',
  analysis: {
    priority: 'routine',
    summary: 'Скидки',
    deadline: null,
    action: null,
    evidence: null,
    warnings: [],
  },
}
const mailbox: MailboxDTO = {
  id: 'm',
  email: 'user@example.org',
  provider: 'mailru',
  lastScannedAt: '',
  aiEnabled: true,
  authType: 'oauth',
  error: null,
  messages: [
    regular,
    { ...regular, uid: 3, key: '17-3', status: 'failed', analysis: null },
    {
      ...regular,
      uid: 2,
      key: '17-2',
      unread: false,
      receivedAt: '2026-09-01T10:00:00.000Z',
      analysis: {
        ...regular.analysis!,
        priority: 'urgent',
        summary: 'Перенос встречи',
        deadline: 'в пятницу',
      },
    },
  ],
}

describe('Личная лента', () => {
  it('показывает срочные первыми и не скрывает ошибки анализа', () => {
    const all = feedItems([mailbox], '', false)
    expect(all.map((m) => m.message.uid)).toEqual([4, 3, 2])
    expect(highlights(all).map((m) => m.message.uid)).toEqual([2, 3])
  })

  it('совмещает поиск по тексту сводки и срокам с фильтром непрочитанных', () => {
    expect(feedItems([mailbox], '  ПЕРЕНОС ', false)[0]?.message.uid).toBe(2)
    expect(feedItems([mailbox], 'пятницу', false)).toHaveLength(1)
    expect(feedItems([mailbox], 'пятницу', true)).toHaveLength(0)
    expect(feedItems([mailbox], 'кафе', true)).toHaveLength(2)
  })
})
