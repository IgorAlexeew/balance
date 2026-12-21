import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { MailActionInput, MailEntryDTO, MailSuggestion } from '@balance/contracts'
import { EventDialog } from '@/features/event-edit'
import { TaskDialog } from '@/features/task-edit'
import { TransactionDialog } from '@/features/transaction-edit'
import { useActiveGroup } from '@/entities/family-group'
import { formatMoney } from '@/shared/lib/format'
import { dialogTriggerProps, useDialogState } from '@/shared/lib/use-dialog-state'
import { CalendarDays, Check, ChevronRight, ListTodo, Wallet } from '@/shared/ui/pen-icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { mailApi } from '../api/mail-api'
import { eventFields, suggestionDetails, taskFields, transactionFields } from '../model/drafts'
import type { FeedItem } from '../model/feed'
import { mailKey } from '../model/queries'

const actions = {
  task: { icon: ListTodo, name: 'Задача', label: 'Создать задачу', done: 'Задача создана' },
  event: { icon: CalendarDays, name: 'Событие', label: 'В календарь', done: 'Событие создано' },
  expense: { icon: Wallet, name: 'Расход', label: 'Добавить расход', done: 'Расход добавлен' },
  income: { icon: Wallet, name: 'Доход', label: 'Добавить доход', done: 'Доход добавлен' },
}

export function SuggestionLabels({ analysis }: { analysis: NonNullable<MailEntryDTO['analysis']> }) {
  const drafts = analysis.suggestions?.filter((s) => !analysis.applied?.includes(s.kind))
  if (!drafts?.length) return null
  return (
    <span className="mail-ideas">
      <span className="sr-only">Предложения ИИ</span>
      {drafts.map((s) => {
        const { icon: Icon, name } = actions[s.kind === 'transaction' ? s.type : s.kind]
        return (
          <span key={s.id}>
            <Icon />
            {name}
            {s.kind === 'transaction' && ' ' + formatMoney(s.amount)}
          </span>
        )
      })}
    </span>
  )
}

interface Draft {
  suggestion: MailSuggestion
  groupId: string | null
}

function DraftEditor({
  target,
  item,
  preview,
  ...dialog
}: {
  target: Draft
  item: FeedItem
  preview: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { groupId, suggestion: s } = target
  const cache = useQueryClient()
  async function apply<T extends MailActionInput>(action: T) {
    try {
      return await mailApi.apply(item.mailbox.id, item.message.key, action)
    } finally {
      void cache.invalidateQueries({ queryKey: mailKey })
    }
  }

  switch (s.kind) {
    case 'task':
      return (
        <TaskDialog
          {...dialog}
          task={null}
          draft={{
            groupId,
            values: taskFields(s),
            create: preview ? null : (input) => apply({ kind: 'task', id: s.id, input }),
          }}
        />
      )
    case 'event':
      return (
        <EventDialog
          {...dialog}
          event={null}
          defaultDate={null}
          draft={{
            groupId,
            values: eventFields(s),
            create: preview ? null : (input) => apply({ kind: 'event', id: s.id, input }),
          }}
        />
      )
    case 'transaction':
      return (
        <TransactionDialog
          {...dialog}
          transaction={null}
          draft={{
            groupId,
            values: transactionFields(s),
            create: preview ? null : (input) => apply({ kind: 'transaction', id: s.id, input }),
          }}
        />
      )
  }
}

export function SuggestedActions({ item, preview }: { item: FeedItem; preview: boolean }) {
  const { analysis, status } = item.message
  const dialog = useDialogState<Draft>()
  const { groups } = useActiveGroup()
  const [groupId, setGroupId] = useState<string | null>(null)
  const pending = status === 'pending'
  const suggestions = analysis?.suggestions ?? []
  const hasChoices = suggestions.some((s) => !analysis?.applied?.includes(s.kind))
  return (
    <section className="mail-suggestions">
      <h3>Что можно сделать</h3>
      {hasChoices && (
        <p>
          {preview
            ? 'В примере можно открыть форму без сохранения.'
            : pending
              ? 'Дождитесь окончания анализа письма.'
              : 'Проверьте поля в форме. Запись появится после сохранения.'}
        </p>
      )}
      {!preview && groups.length > 0 && hasChoices && (
        <div className="mail-destination">
          <Select
            value={groupId ?? 'personal'}
            onValueChange={(id) => setGroupId(id === 'personal' ? null : id)}
          >
            <SelectTrigger aria-label="Куда добавить" size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent aria-label="Куда добавить">
              <SelectItem value="personal">Личное</SelectItem>
              {groups.map((group) => (
                <SelectItem key={group.id} value={group.id}>
                  {group.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {groupId && <p>Участники группы увидят сохранённые поля. Само письмо останется личным.</p>}
        </div>
      )}
      <ul>
        {suggestions.map((s) => {
          const { icon: Icon, label, done } = actions[s.kind === 'transaction' ? s.type : s.kind]
          const saved = analysis?.applied?.includes(s.kind)
          return (
            <li key={s.id}>
              <button
                type="button"
                {...dialogTriggerProps}
                disabled={pending || saved}
                onClick={() => dialog.openWith({ suggestion: s, groupId })}
              >
                <Icon />
                <span>
                  <strong>{saved ? done : label}</strong>
                  {!saved && (
                    <>
                      <span>{s.title}</span>
                      <span>{suggestionDetails(s)}</span>
                    </>
                  )}
                </span>
                {saved ? <Check /> : <ChevronRight />}
              </button>
              {!saved && <blockquote>«{s.quote}»</blockquote>}
            </li>
          )
        })}
      </ul>
      {dialog.target && (
        <DraftEditor
          key={dialog.key}
          item={item}
          preview={preview}
          target={dialog.target}
          open={dialog.open}
          onOpenChange={dialog.setOpen}
        />
      )}
    </section>
  )
}
