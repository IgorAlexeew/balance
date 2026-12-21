import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import {
  MAIL_LIMIT,
  mailPasswordSchema,
  type MailDTO,
  type MailPasswordInput,
  type MailProvider,
} from '@balance/contracts'
import { useAppConfig } from '@/entities/session'
import { YandexLoginButton } from '@/features/auth'
import { dialogTriggerProps, useDialogState } from '@/shared/lib/use-dialog-state'
import { Button, SubmitButton } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Field, FieldLabel, FieldError, FieldDescription } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { ArrowLeft, ArrowRight, Lock, Plus } from '@/shared/ui/pen-icons'
import { Spinner } from '@/shared/ui/spinner'
import { mailApi } from '../api/mail-api'
import { mailKey } from '../model/queries'
import { MailArt, ProviderMark } from './mail-art'

const providers = {
  yandex: {
    name: 'Яндекс Почта',
    help: 'https://yandex.ru/support/yandex-360/customers/mail/ru/mail-clients/others',
    hint: 'В настройках Яндекс Почты разрешите IMAP и «Пароли приложений и OAuth-токены».',
  },
  mailru: {
    name: 'Почта Mail',
    help: 'https://help.mail.ru/mail/login/mailer/',
    hint: 'Включите IMAP в настройках безопасности Mail. Даже если сервис выдаст более широкие права, «Баланс» будет только читать входящие.',
  },
}

function PasswordForm({ provider, onSuccess }: { provider: MailProvider; onSuccess: () => void }) {
  const cache = useQueryClient()
  const form = useForm<MailPasswordInput>({
    resolver: zodResolver(mailPasswordSchema),
    defaultValues: { provider, email: '', password: '' },
  })
  const { errors, isSubmitting } = form.formState
  return (
    <form
      autoComplete="off"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await mailApi.connect(values)
          toast.success('Ящик подключён')
          await cache.invalidateQueries({ queryKey: mailKey })
          onSuccess()
        } catch (error) {
          form.resetField('password')
          form.setError('root', { message: (error as Error).message })
        }
      })}
    >
      <Field data-invalid={!!errors.email}>
        <FieldLabel htmlFor={provider + '-email'}>Адрес почты</FieldLabel>
        <Input
          id={provider + '-email'}
          type="email"
          autoCapitalize="none"
          aria-invalid={!!errors.email}
          aria-describedby="mail-address-error"
          placeholder={provider === 'yandex' ? 'name@yandex.ru' : 'name@mail.ru'}
          {...form.register('email')}
        />
        <FieldError id="mail-address-error" errors={[errors.email]} />
      </Field>
      <Field data-invalid={!!errors.password}>
        <FieldLabel htmlFor={provider + '-password'}>Пароль приложения</FieldLabel>
        <Input
          id={provider + '-password'}
          type="password"
          autoComplete="new-password"
          aria-invalid={!!errors.password}
          aria-describedby="mail-password-hint mail-password-error"
          {...form.register('password')}
        />
        <FieldDescription id="mail-password-hint">
          Создайте отдельный пароль для «Баланса». Не вводите основной пароль от почты.
        </FieldDescription>
        <FieldError id="mail-password-error" errors={[errors.password]} />
      </Field>
      <FieldError errors={[errors.root]} />
      <SubmitButton busy={isSubmitting}>Подключить ящик</SubmitButton>
    </form>
  )
}

function ConnectProvider({
  provider,
  data,
  onSuccess,
}: {
  provider: MailProvider
  data: MailDTO
  onSuccess: () => void
}) {
  const info = providers[provider]
  const authorize = useMutation({
    mutationFn: () => mailApi.authorize(provider),
    onSuccess: ({ url }) => window.location.assign(url),
  })
  const [password, setPassword] = useState(!data.oauth[provider])
  return (
    <>
      <DialogHeader>
        <DialogTitle>{info.name}</DialogTitle>
        <DialogDescription className="mail-provider-hint">
          <ProviderMark provider={provider} />
          <span>
            {info.hint}{' '}
            <a href={info.help} target="_blank" rel="noopener noreferrer">
              Инструкция
            </a>
          </span>
        </DialogDescription>
      </DialogHeader>
      {password ? (
        <PasswordForm provider={provider} onSuccess={onSuccess} />
      ) : (
        <>
          <p>
            Подтвердите доступ на странице почтового сервиса. В ленте появятся до {MAIL_LIMIT} последних
            писем. Анализ включается отдельно.
          </p>
          {authorize.isError && <p role="alert">{authorize.error.message}</p>}
          <Button disabled={authorize.isPending} onClick={() => authorize.mutate()}>
            Подключить через OAuth {authorize.isPending ? <Spinner /> : <ArrowRight />}
          </Button>
        </>
      )}
      {data.oauth[provider] && data.appPasswords && (
        <Button
          variant="ghost"
          size="sm"
          disabled={authorize.isPending}
          onClick={() => {
            authorize.reset()
            setPassword(!password)
          }}
        >
          {password ? <ArrowLeft /> : <Lock />}
          {password ? 'Вернуться к OAuth' : 'Использовать пароль приложения'}
        </Button>
      )}
    </>
  )
}

function Choices({ data, choose }: { data: MailDTO; choose: (value: MailProvider) => void }) {
  return (
    <div className="mail-choices">
      {(['yandex', 'mailru'] as const).map((provider) => {
        const enabled = data.appPasswords || data.oauth[provider]
        return (
          <Button
            key={provider}
            {...dialogTriggerProps}
            variant="outline"
            disabled={!enabled}
            onClick={() => choose(provider)}
          >
            <ProviderMark provider={provider} />
            <span>
              {providers[provider].name}
              {!enabled && <small>Пока недоступна</small>}
            </span>
            {enabled && <ArrowRight />}
          </Button>
        )
      })}
    </div>
  )
}

export function ConnectMailbox({ data, initial = false }: { data: MailDTO; initial?: boolean }) {
  const dialog = useDialogState<MailProvider>()
  return (
    <>
      {initial ? (
        <Choices data={data} choose={dialog.openWith} />
      ) : (
        <Button {...dialogTriggerProps} onClick={() => dialog.openWith()} aria-label="Подключить ящик">
          <Plus /> <span>Подключить ящик</span>
        </Button>
      )}
      <Dialog open={dialog.open} onOpenChange={dialog.setOpen}>
        <DialogContent className="mail-connect">
          {dialog.target ? (
            <ConnectProvider
              key={dialog.target}
              provider={dialog.target}
              data={data}
              onSuccess={() => dialog.setOpen(false)}
            />
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Подключить ящик</DialogTitle>
                <DialogDescription>Выберите почтовый сервис.</DialogDescription>
              </DialogHeader>
              <Choices data={data} choose={dialog.openWith} />
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

export function MailCover({ data, preview }: { data: MailDTO; preview: () => void }) {
  const { data: config } = useAppConfig()
  const demo = data.disabled === 'demo'
  return (
    <section className="mail-cover">
      <MailArt />
      <h2>{data.disabled ? 'Важное из писем' : 'Подключите почтовый ящик'}</h2>
      <p>
        Соберите письма из Яндекс Почты и Mail в одной ленте. ИИ выделит важные события, сроки и просьбы из
        писем и вложений.
      </p>
      {demo ? (
        <>
          <div className="mail-preview-actions">
            <Button onClick={preview}>
              Посмотреть пример <ArrowRight />
            </Button>
            {config?.auth.yandex && <YandexLoginButton />}
          </div>
          <p className="mail-privacy">
            <Lock />
            <span>
              В демо-аккаунте доступны только примеры. Для подключения своей почты войдите через Яндекс ID.
            </span>
          </p>
        </>
      ) : data.disabled ? (
        <p className="mail-privacy">
          <Lock />
          <span>
            Подключение пока недоступно. Проверьте ключ шифрования и настройки почтовых сервисов на сервере.
          </span>
        </p>
      ) : (
        <>
          <ConnectMailbox data={data} initial />
          <p className="mail-privacy">
            <Lock />
            <span>
              В ленте появятся до {MAIL_LIMIT} последних входящих. Отметки о прочтении сохранятся. Анализ
              можно включить после подключения.
            </span>
          </p>
        </>
      )}
    </section>
  )
}
