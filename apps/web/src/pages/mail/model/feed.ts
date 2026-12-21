import type { MailboxDTO, MailEntryDTO } from '@balance/contracts'

export interface FeedItem {
  mailbox: MailboxDTO
  message: MailEntryDTO
}

export function feedItems(boxes: MailboxDTO[], search: string, unread: boolean) {
  const query = search.trim().toLowerCase()
  return boxes
    .flatMap((mailbox) => mailbox.messages.map((message) => ({ mailbox, message })))
    .filter(
      ({ message: m, mailbox }) =>
        (!unread || m.unread) &&
        [
          m.subject,
          m.sender,
          m.address,
          mailbox.email,
          m.analysis?.summary,
          m.analysis?.action,
          m.analysis?.deadline,
          ...(m.analysis?.suggestions?.map((suggestion) => suggestion.title) ?? []),
        ]
          .join(' ')
          .toLowerCase()
          .includes(query),
    )
    .sort((a, b) => (b.message.receivedAt ?? '').localeCompare(a.message.receivedAt ?? ''))
}

export function highlights(items: FeedItem[]) {
  return items
    .filter(({ message: m }) => m.status === 'failed' || (m.analysis && m.analysis.priority !== 'routine'))
    .sort(
      (a, b) =>
        Number(b.message.analysis?.priority === 'urgent') - Number(a.message.analysis?.priority === 'urgent'),
    )
}
