import {
  MAIL_INITIAL_ANALYSIS_COUNT,
  MAIL_INTERVAL_MINUTES,
  type MailboxDTO,
  type MailDTO,
} from '@balance/contracts'
import { fmtDateTime } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { BrushLabel } from '@/shared/ui/paper-surface'
import { CheckCircle2, RefreshCw, Sparkles } from '@/shared/ui/pen-icons'
import { Spinner } from '@/shared/ui/spinner'
import { mailApi } from '../api/mail-api'
import { useMailAction } from '../model/queries'
import { MailArt, ProviderMark } from './mail-art'

const errors = {
  access: 'Доступ к почте закрыт. Проверьте IMAP и подключите ящик заново.',
  unavailable: 'Не удалось обновить почту. Показаны данные последней проверки.',
  config: 'Проверьте настройки доступа и ключ шифрования на сервере.',
}

export function AnalysisButton({
  box,
  ai,
  messageKey,
}: {
  box: MailboxDTO
  ai: MailDTO['ai']
  messageKey?: string
}) {
  const turnOff = !messageKey && box.aiEnabled
  const action = useMailAction(
    () => (messageKey ? mailApi.analyze(box.id, messageKey) : mailApi.toggle(box.id, !turnOff)),
    messageKey ? 'Письмо в очереди на анализ' : turnOff ? 'Автоанализ отключён' : 'Автоанализ включён',
  )
  if (!ai && !turnOff) return null
  const analyzed = messageKey && box.messages.find((m) => m.key === messageKey)?.analysis
  const label = messageKey
    ? analyzed
      ? 'Разобрать заново'
      : 'Разобрать письмо'
    : turnOff
      ? 'Отключить автоанализ'
      : 'Включить автоанализ'
  return (
    <ConfirmDialog
      title={label + '?'}
      confirmLabel={turnOff ? 'Отключить' : 'Разрешить анализ'}
      destructive={false}
      trigger={
        <Button variant={turnOff ? 'ghost' : 'outline'} size="sm" disabled={action.isPending}>
          {action.isPending ? <Spinner /> : <Sparkles />}
          {label}
        </Button>
      }
      description={
        turnOff ? (
          'Новые письма не будут отправляться в модель. Ожидающие задания удалятся. Готовые сводки останутся в ленте.'
        ) : (
          <span className="mail-consent">
            <span>
              «Баланс» передаст в {ai?.model} через {ai?.host} отправителя, тему, дату, текст и содержимое
              поддерживаемых вложений{ai?.images && ', включая изображения'}. Расходуется лимит вашего API.
            </span>
            <span>
              {messageKey
                ? 'Разрешение действует только для этого письма.'
                : `Будут обработаны последние ${MAIL_INITIAL_ANALYSIS_COUNT} писем ящика ${box.email} и новые входящие. Автоанализ можно отключить.`}
            </span>
          </span>
        )
      }
      onConfirm={() => action.mutate()}
    />
  )
}

function Account({ box, ai }: { box: MailboxDTO; ai: MailDTO['ai'] }) {
  const scan = useMailAction(() => mailApi.scan(box.id), 'Почта проверена')
  const remove = useMailAction(() => mailApi.disconnect(box.id), 'Ящик отключён')
  return (
    <section className="mail-account" aria-label={box.email}>
      <div className="mail-account-name">
        <ProviderMark provider={box.provider} />
        <div>
          <h3>{box.email}</h3>
          <p>{box.authType === 'oauth' ? 'OAuth' : 'Пароль приложения'}</p>
        </div>
      </div>
      {box.error && (
        <p className="mail-error" role="alert">
          {errors[box.error]}
        </p>
      )}
      <p>Проверено {fmtDateTime(box.lastScannedAt)}</p>
      <div className="mail-account-tools">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => scan.mutate()}
          disabled={scan.isPending || remove.isPending}
        >
          {scan.isPending ? <Spinner /> : <RefreshCw />}Проверить
        </Button>
        <ConfirmDialog
          title="Отключить ящик?"
          description={`Данные подключения, заголовки и сводки для ${box.email} будут удалены из «Баланса». Письма останутся в почте. Разрешение или пароль приложения можно отозвать в настройках почтового сервиса.`}
          trigger={
            <button
              type="button"
              className="mail-disconnect"
              disabled={remove.isPending}
              aria-label={'Отключить ' + box.email}
            >
              <BrushLabel>Отключить</BrushLabel>
            </button>
          }
          onConfirm={() => remove.mutate()}
          confirmLabel="Отключить"
        />
      </div>
      {box.aiEnabled && ai && (
        <p className="mail-enabled">
          <CheckCircle2 />
          Автоанализ включён
        </p>
      )}
      <AnalysisButton box={box} ai={ai} />
      {!ai && <p>Для анализа писем настройте AI_API_KEY на сервере.</p>}
    </section>
  )
}

export function Mailboxes({ data }: { data: MailDTO }) {
  return (
    <div className="mail-accounts" id="mailboxes">
      <MailArt />
      <h2>Мои ящики</h2>
      <p>Проверка каждые {MAIL_INTERVAL_MINUTES} мин</p>
      {data.mailboxes.map((box) => (
        <Account key={box.id} box={box} ai={data.ai} />
      ))}
      <p className="mail-note">
        Открытие письма не меняет отметку о прочтении. Важные даты и суммы сверяйте с оригиналом.
      </p>
    </div>
  )
}
