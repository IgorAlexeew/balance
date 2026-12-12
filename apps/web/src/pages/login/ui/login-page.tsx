import { Characters } from '@/shared/ui/notebook'
import { Navigate, useSearchParams } from 'react-router'
import { useAppConfig, useViewer } from '@/entities/session'
import { DemoLoginForm, YandexLoginButton } from '@/features/auth'
import { routes } from '@/shared/config'
const ERRORS: Record<string, string> = {
  yandex_denied: 'Вход через Яндекс отменён',
  yandex_state: 'Сессия входа устарела — попробуйте ещё раз',
  yandex_failed: 'Не удалось получить данные от Яндекса — попробуйте позже',
  yandex_disabled: 'Вход через Яндекс не настроен на сервере',
}

export function LoginPage() {
  const { data: viewer } = useViewer()
  const { data: config, isError, refetch } = useAppConfig()
  const [params] = useSearchParams()
  const error = params.get('error')

  if (viewer) return <Navigate to={routes.dashboard} replace />

  const yandexEnabled = config?.auth.yandex ?? false
  const demoEnabled = config?.auth.demo ?? false

  return (
    <main className="login">
      <div className="paper">
        <Characters />
        <h1>Баланс</h1>
        <p className="login-sub">Задачи, календарь и бюджет семьи</p>
        {error && (
          <p role="alert" className="text-destructive">
            {ERRORS[error] ?? 'Не удалось войти'}
          </p>
        )}
        {yandexEnabled && <YandexLoginButton disabled={false} />}
        {demoEnabled && <DemoLoginForm />}
        {isError ? (
          <button className="ink-link" onClick={() => void refetch()}>
            Повторить подключение
          </button>
        ) : (
          !config && <p>Проверяем доступные способы входа…</p>
        )}
        {config && !yandexEnabled && !demoEnabled && (
          <p>Вход временно недоступен. Обратитесь к администратору.</p>
        )}
      </div>
    </main>
  )
}
