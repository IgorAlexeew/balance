import { useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { MailContentDTO, MailDTO, MailEntryDTO } from '@balance/contracts'
import { isApiError } from '@/shared/api'
import { fmtDateTime } from '@/shared/lib/format'
import { dialogTriggerProps } from '@/shared/lib/use-dialog-state'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Clock, ChevronRight, ChevronDown, Mail, Paperclip, Sparkles } from '@/shared/ui/pen-icons'
import { Skeleton } from '@/shared/ui/skeleton'
import { mailApi } from '../api/mail-api'
import { exampleLetter } from '../model/example'
import type { FeedItem } from '../model/feed'
import { AnalysisButton } from './mailbox'
import { SuggestedActions, SuggestionLabels } from './suggested-actions'

const priorities = {
  urgent: 'Срочно',
  important: 'Важно',
  review: 'Проверить',
  routine: 'Обычное',
}

function Priority({ message }: { message: MailEntryDTO }) {
  if (message.status === 'failed')
    return (
      <span className="mail-flag" data-priority="urgent">
        Ошибка анализа
      </span>
    )
  if (message.status === 'pending') return <span className="mail-flag">В очереди</span>
  if (!message.analysis) return null
  const level = message.analysis.priority
  return (
    <span className="mail-flag" data-priority={level}>
      {priorities[level]}
    </span>
  )
}

function Deadline({ text }: { text: string }) {
  return (
    <span className="mail-deadline">
      <Clock />
      {text}
    </span>
  )
}

export function MessageRow({
  item,
  onOpen,
  detailed,
  showMailbox,
}: {
  item: FeedItem
  onOpen: () => void
  detailed: boolean
  showMailbox: boolean
}) {
  const { message, mailbox } = item
  const { analysis } = message
  return (
    <li>
      <button
        {...dialogTriggerProps}
        type="button"
        className="mail-row"
        onClick={onOpen}
        data-unread={message.unread}
      >
        <span className="mail-mark">
          <Mail />
          {message.unread && <span className="sr-only">Не прочитано</span>}
        </span>
        <span className="mail-line">
          <span className="mail-from">{message.sender || message.address || 'Неизвестный отправитель'}</span>
          <span className="mail-time">{fmtDateTime(message.receivedAt)}</span>
        </span>
        <span className="mail-details">
          <span className="mail-subject">
            <Priority message={message} />
            <strong>{message.subject || 'Без темы'}</strong>
          </span>
          {analysis && (
            <span className="mail-summary" data-full={detailed}>
              {analysis.summary}
            </span>
          )}
          {detailed && analysis?.action && <span className="mail-action">{analysis.action}</span>}
          {analysis?.deadline && <Deadline text={analysis.deadline} />}
          {detailed && analysis && <SuggestionLabels analysis={analysis} />}
          {!!analysis?.warnings.length && <span className="mail-warning">Частичный анализ</span>}
          {showMailbox && <span className="mail-receiver">{mailbox.email}</span>}
        </span>
        <ChevronRight className="mail-arrow" />
      </button>
    </li>
  )
}

function Letter({ content }: { content: MailContentDTO }) {
  return (
    <div className="mail-letter">
      <h3>Текст письма</h3>
      <p>{content.body || 'В письме нет доступного текста.'}</p>
      {content.truncated && <p className="mail-warning">Показано начало большого письма.</p>}
      {!!content.attachments.length && (
        <div className="mail-attachments">
          <h3>Вложения</h3>
          {content.attachments.map(({ name }, index) => (
            <p key={index}>
              <Paperclip />
              {name}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

function OriginalLetter({ item }: { item: FeedItem }) {
  const { message, mailbox } = item
  const content = useQuery({
    queryKey: ['mail-content', mailbox.id, message.key],
    queryFn: () => mailApi.open(mailbox.id, message.key),
    gcTime: 0,
    staleTime: Infinity,
    retry: (count, error) => count < 3 && isApiError(error, 409),
  })
  if (content.isPending) return <Skeleton className="h-24" />
  if (content.isError)
    return (
      <div role="alert" className="mail-status">
        <p>{content.error.message}</p>
        <Button variant="outline" size="sm" onClick={() => void content.refetch()}>
          Повторить
        </Button>
      </div>
    )
  return <Letter content={content.data} />
}

export function MessageDialog({
  item,
  ai,
  open,
  onOpenChange,
  preview,
}: {
  item: FeedItem
  ai: MailDTO['ai']
  open: boolean
  onOpenChange: (open: boolean) => void
  preview: boolean
}) {
  const { message, mailbox } = item
  const analysis = message.analysis
  const letter = useRef<HTMLDivElement>(null)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mail-reader">
        <DialogHeader>
          <DialogTitle>{message.subject || 'Без темы'}</DialogTitle>
          <DialogDescription>
            {message.sender} {message.address && '‹' + message.address + '›'}
            <br />
            {fmtDateTime(message.receivedAt)} · {preview ? 'Пример письма' : mailbox.email}
          </DialogDescription>
        </DialogHeader>
        <div className="mail-reader-actions">
          <Priority message={message} />
          {!preview && message.status !== 'pending' && (
            <AnalysisButton box={mailbox} ai={ai} messageKey={message.key} />
          )}
        </div>
        {analysis && (
          <section className="mail-insight">
            <header>
              <h3>
                <Sparkles />
                Выводы ИИ
              </h3>
              <button
                type="button"
                className="ink-link"
                onClick={() => {
                  letter.current?.focus({ preventScroll: true })
                  letter.current?.scrollIntoView({ block: 'start' })
                }}
              >
                К тексту <ChevronDown />
              </button>
            </header>
            <p>{analysis.summary}</p>
            {analysis.action && <p className="mail-action">{analysis.action}</p>}
            {analysis.deadline && <Deadline text={analysis.deadline} />}
            {analysis.evidence && !analysis.suggestions?.some((s) => s.quote === analysis.evidence) && (
              <blockquote>«{analysis.evidence}»</blockquote>
            )}
            {analysis.warnings.map((w, index) => (
              <p key={index} className="mail-warning">
                {w}
              </p>
            ))}
          </section>
        )}
        {!!analysis?.suggestions?.length && <SuggestedActions item={item} preview={preview} />}
        <div ref={letter} tabIndex={-1} role="region" aria-label="Оригинал письма" className="mail-original">
          {preview ? <Letter content={exampleLetter(message.uid)} /> : <OriginalLetter item={item} />}
        </div>
      </DialogContent>
    </Dialog>
  )
}
