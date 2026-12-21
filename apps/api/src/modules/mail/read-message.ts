import { buffer } from 'node:stream/consumers'
import { Parser } from 'htmlparser2'
import type { ImapFlow, MessageStructureObject } from 'imapflow'
import type { MailContentDTO } from '@balance/contracts'
import { notFound } from '../../common/api-error'

const BODY_BYTES = 512 * 1024
const FILE_BYTES = 4 * 1024 * 1024
const FILE_COUNT = 4

export interface MessageFile {
  name: string
  type: string
  data: Buffer
  charset?: string
}

export interface MessageContent {
  content: MailContentDTO
  files: MessageFile[]
  warnings: string[]
}

export function plainText(html: string) {
  const hidden = new Set(['script', 'style', 'head', 'template', 'svg', 'iframe', 'object'])
  const blocks = new Set(['br', 'p', 'div', 'tr', 'li', 'blockquote', 'h1', 'h2', 'h3'])
  const parts: string[] = []
  let skip = 0
  new Parser({
    onopentag(name) {
      if (hidden.has(name)) skip++
      if (!skip && blocks.has(name)) parts.push('\n')
    },
    ontext(text) {
      if (!skip) parts.push(text.replace(/\s+/g, ' '))
    },
    onclosetag(name) {
      if (hidden.has(name)) skip--
      if (!skip && blocks.has(name)) parts.push('\n')
      if (!skip && name === 'td') parts.push(' ')
    },
  }).end(html)
  return parts
    .join('')
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function splitParts(root: MessageStructureObject) {
  const texts: MessageStructureObject[] = []
  const attachments: { part: MessageStructureObject; name: string }[] = []
  function visit(part: MessageStructureObject) {
    const name =
      part.dispositionParameters?.filename ||
      part.parameters?.name ||
      (part.type === 'text/calendar' ? 'Приглашение.ics' : undefined)
    if (part.type.startsWith('multipart/') && !name && part.disposition !== 'attachment') {
      part.childNodes?.forEach(visit)
    } else if (
      part.disposition !== 'attachment' &&
      !name &&
      ['text/plain', 'text/html'].includes(part.type)
    ) {
      texts.push(part)
    } else if (part.disposition !== 'inline' || name) {
      attachments.push({ part, name: name?.slice(0, 200) || 'Вложение ' + (attachments.length + 1) })
    }
  }
  visit(root)
  const plain = texts.find((part) => part.type === 'text/plain')
  const html = texts.find((part) => part.type === 'text/html')
  return { bodies: [plain, html], attachments }
}

function supportedFile(type: string, name: string) {
  return (
    [
      'application/pdf',
      'text/plain',
      'text/csv',
      'text/html',
      'text/calendar',
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
    ].includes(type) || /\.(pdf|docx|xlsx|txt|csv|md|ics|html?)$/i.test(name)
  )
}

/** IMAP BODY.PEEK для отдельных MIME-частей. У провайдера UID может повториться после смены UIDVALIDITY. */
export async function readMessage(
  client: ImapFlow,
  uidValidity: string,
  uid: number,
  withFiles: boolean,
): Promise<MessageContent> {
  const mailbox = await client.mailboxOpen('INBOX', { readOnly: true })
  const missing = () => notFound('Письмо недоступно. Проверьте ящик ещё раз')
  if (mailbox.uidValidity.toString() !== uidValidity) throw missing()
  const message = await client.fetchOne(uid, { uid: true, flags: true, bodyStructure: true }, { uid: true })
  if (!message || message.uid !== uid || !message.bodyStructure || message.flags?.has('\\Deleted'))
    throw missing()

  const { bodies, attachments } = splitParts(message.bodyStructure)
  const content: MailContentDTO = {
    body: '',
    truncated: false,
    attachments: attachments.map(({ part, name }) => ({ name, size: part.size ?? null })),
  }
  for (const body of bodies) {
    if (!body || body.size === 0) continue
    const download = await client.download(uid, body.part || '1', { uid: true, maxBytes: BODY_BYTES + 1 })
    if (!download.content) throw missing()
    const bytes = await buffer(download.content)
    content.truncated = bytes.length > BODY_BYTES
    const text = bytes.subarray(0, BODY_BYTES).toString('utf8')
    content.body = body.type === 'text/html' ? plainText(text) : text.trim()
    if (content.body) break
  }
  const files: MessageFile[] = []
  const warnings: string[] = []
  if (!withFiles) return { content, files, warnings }

  let remaining = 2 * FILE_BYTES
  for (const { part, name } of attachments.slice(0, FILE_COUNT)) {
    if (!supportedFile(part.type, name)) {
      warnings.push('Формат не поддерживается — ' + name)
      continue
    }
    const limit = Math.min(FILE_BYTES, remaining)
    if (!limit || (part.size ?? 0) > limit * 2) {
      warnings.push('Слишком большой файл — ' + name)
      continue
    }
    const download = await client.download(uid, part.part || '1', {
      uid: true,
      maxBytes: limit + 1,
      decodeText: false,
      chunkSize: 256 * 1024,
    })
    if (!download.content) {
      warnings.push('Не удалось получить файл — ' + name)
      continue
    }
    const data = await buffer(download.content)
    remaining -= Math.min(remaining, data.length)
    if (data.length > limit) warnings.push('Превышен размер файла — ' + name)
    else files.push({ name, data, type: part.type, charset: download.meta.charset })
  }
  if (attachments.length > FILE_COUNT) warnings.push('Обработаны только первые четыре вложения')
  return { content, files, warnings }
}
