import { useState } from 'react'
import { useSearchParams } from 'react-router'
import type { MailDTO } from '@balance/contracts'
import { useDialogState } from '@/shared/lib/use-dialog-state'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { PageHeading } from '@/shared/ui/notebook'
import { NotebookSearch } from '@/shared/ui/notebook-search'
import { ArrowLeft, ChevronDown, Mail, Sparkles, X } from '@/shared/ui/pen-icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import { Spinner } from '@/shared/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { exampleBox } from '../model/example'
import { feedItems, highlights } from '../model/feed'
import { useMail } from '../model/queries'
import { ConnectMailbox, MailCover } from './connect'
import { MailArt } from './mail-art'
import { Mailboxes } from './mailbox'
import { MessageDialog, MessageRow } from './message'
import './mail.css'

const connectionText = new Map([
  ['connected', 'Ящик подключён. Чтобы получать сводки, включите автоанализ.'],
  ['denied', 'Вы не разрешили доступ к почте. Подключение отменено.'],
  ['expired', 'Запрос на подключение устарел. Повторите подключение в этой вкладке.'],
  [
    'scope',
    'Почтовый сервис не выдал право IMAP. Проверьте разрешения OAuth или используйте пароль приложения.',
  ],
  ['access', 'Не удалось прочитать почту. Включите IMAP в настройках ящика и повторите подключение.'],
  ['config', 'Проверьте параметры OAuth и разрешения почтового приложения на сервере.'],
  ['unavailable', 'Не удалось получить почту. Повторите подключение позже.'],
])

function ConnectionNotice() {
  const [params, setParams] = useSearchParams()
  const status = params.get('connection')
  if (!status || !connectionText.has(status)) return null
  return (
    <div role="status" className="mail-status" data-error={status !== 'connected'}>
      {connectionText.get(status)}
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label="Закрыть"
        onClick={() => setParams({}, { replace: true })}
      >
        <X />
      </Button>
    </div>
  )
}

function AccountGuide({ data, preview }: { data: MailDTO; preview: boolean }) {
  const [expanded, setExpanded] = useState(false)
  if (preview)
    return (
      <aside className="mail-explainer">
        <MailArt />
        <h2>Пример ленты</h2>
        <p>
          Откройте письмо от студии, чтобы посмотреть задачу и событие. В чеке от кофейни есть пример расхода.
        </p>
        <p>В личном аккаунте здесь будут ваши ящики. Для каждого можно настроить автоанализ.</p>
      </aside>
    )
  return (
    <aside className="mail-guide" data-expanded={expanded}>
      <Button
        variant="outline"
        aria-expanded={expanded}
        aria-controls="mailboxes"
        onClick={() => setExpanded(!expanded)}
      >
        Мои ящики · {data.mailboxes.length}
        <ChevronDown />
      </Button>
      {!expanded && data.mailboxes.some((box) => box.error) && (
        <p className="mail-error">Проверьте подключение в разделе «Мои ящики».</p>
      )}
      <Mailboxes data={data} />
    </aside>
  )
}

function InboxFeed({ data, preview }: { data: MailDTO; preview: boolean }) {
  const [search, setSearch] = useState('')
  const [mailboxId, setMailboxId] = useState('all')
  const [unread, setUnread] = useState(false)
  const dialog = useDialogState<{ id: string; key: string }>()
  const boxes = preview ? [exampleBox] : data.mailboxes
  const filter = boxes.find((box) => box.id === mailboxId)
  const all = feedItems(filter ? [filter] : boxes, search, unread)
  const important = highlights(all)
  const pending = all.filter((item) => item.message.status === 'pending').length
  const currentBox = boxes.find((box) => box.id === dialog.target?.id)
  const currentMessage = currentBox?.messages.find((m) => m.key === dialog.target?.key)
  const hasAnalysis = boxes.some((box) => box.aiEnabled || box.messages.some((m) => m.status !== 'idle'))
  const filtered = search || unread

  return (
    <div className="mail-spread">
      <section className="mail-index">
        <div className="mail-search">
          <NotebookSearch
            id="find-mail"
            value={search}
            change={setSearch}
            label="Поиск по письмам и сводкам"
            placeholder="Поиск по почте"
          />
          {boxes.length > 1 && (
            <Select value={filter?.id ?? 'all'} onValueChange={setMailboxId}>
              <SelectTrigger aria-label="Почтовый ящик" size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent aria-label="Почтовый ящик">
                <SelectItem value="all">Все ящики</SelectItem>
                {boxes.map((box) => (
                  <SelectItem key={box.id} value={box.id}>
                    {box.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <Tabs defaultValue={hasAnalysis ? 'important' : 'all'}>
          <div className="mail-filters">
            <TabsList aria-label="Письма">
              <TabsTrigger value="important" mark={<Sparkles />}>
                Важное · {important.length}
              </TabsTrigger>
              <TabsTrigger value="all" mark={<Mail />}>
                Все письма · {all.length}
              </TabsTrigger>
            </TabsList>
            <label>
              <Checkbox checked={unread} onCheckedChange={(checked) => setUnread(checked === true)} />
              Непрочитанные
            </label>
          </div>
          {pending > 0 && (
            <p className="mail-pending" role="status">
              <Spinner />В очереди на анализ — {pending}. Результаты появятся автоматически.
            </p>
          )}
          {(['important', 'all'] as const).map((tab) => {
            const items = tab === 'important' ? important : all
            const emptyTab = tab === 'important' && all.length > 0
            return (
              <TabsContent value={tab} key={tab}>
                {items.length ? (
                  <ul className="mail-list">
                    {items.map((item) => (
                      <MessageRow
                        key={item.mailbox.id + item.message.key}
                        item={item}
                        detailed={tab === 'important'}
                        showMailbox={!filter && boxes.length > 1}
                        onOpen={() => dialog.openWith({ id: item.mailbox.id, key: item.message.key })}
                      />
                    ))}
                  </ul>
                ) : (
                  <div className="mail-empty" role="status">
                    <Mail />
                    <h2>
                      {emptyTab
                        ? 'Важных писем пока нет'
                        : filtered
                          ? 'Нет совпадений'
                          : 'Во входящих пока пусто'}
                    </h2>
                    <p>
                      {emptyTab
                        ? hasAnalysis
                          ? 'Здесь появятся важные события, сроки и письма, требующие проверки.'
                          : 'Включите автоанализ для ящика или откройте нужное письмо и выберите «Разобрать письмо».'
                        : filtered
                          ? 'Попробуйте изменить запрос или фильтр.'
                          : 'Новые письма появятся после проверки почты.'}
                    </p>
                    {filtered && (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setSearch('')
                          setUnread(false)
                          document.getElementById('find-mail')?.focus()
                        }}
                      >
                        Сбросить фильтры
                      </Button>
                    )}
                  </div>
                )}
              </TabsContent>
            )
          })}
        </Tabs>
      </section>
      <AccountGuide data={data} preview={preview} />
      {currentBox && currentMessage && (
        <MessageDialog
          key={dialog.key}
          item={{ mailbox: currentBox, message: currentMessage }}
          ai={data.ai}
          open={dialog.open}
          onOpenChange={dialog.setOpen}
          preview={preview}
        />
      )}
    </div>
  )
}

export function MailPage() {
  const { data, isPending, isError, error, refetch } = useMail()
  const [example, setExample] = useState(false)
  const preview = example && data?.disabled === 'demo'
  const connected = !!data?.mailboxes.length
  return (
    <div className="mail-book">
      <PageHeading title="Почта" scope={preview ? 'Вымышленные письма' : 'Письма видны только вам'}>
        {preview ? (
          <Button size="sm" variant="outline" onClick={() => setExample(false)} aria-label="Закрыть пример">
            <ArrowLeft />
            <span>Закрыть пример</span>
          </Button>
        ) : (
          connected && data && !data.disabled && <ConnectMailbox data={data} />
        )}
      </PageHeading>
      <ConnectionNotice />
      {isError && (
        <div role="alert" className="mail-status" data-error>
          {error.message}
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            Повторить
          </Button>
        </div>
      )}
      {isPending && <Skeleton className="h-52" />}
      {data &&
        (connected || preview ? (
          <InboxFeed data={data} preview={preview} />
        ) : (
          <MailCover data={data} preview={() => setExample(true)} />
        ))}
    </div>
  )
}
