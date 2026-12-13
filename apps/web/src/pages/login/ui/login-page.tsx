import { Characters, PaperCorners } from '@/shared/ui/notebook'
import { Navigate, useSearchParams } from 'react-router'
import { useAppConfig, useViewer } from '@/entities/session'
import { DemoLoginForm, YandexLoginButton } from '@/features/auth'
import { routes } from '@/shared/config'
import { Spinner } from '@/shared/ui/spinner'
import { Button } from '@/shared/ui/button'
import { RotateCcw } from '@/shared/ui/pen-icons'

const ERRORS: Record<string, string> = {
  yandex_denied: 'Вход через Яндекс отменён',
  yandex_state: 'Время входа истекло. Попробуйте ещё раз.',
  yandex_failed: 'Не удалось получить данные от Яндекса. Попробуйте позже.',
  yandex_disabled: 'Вход через Яндекс не настроен на сервере',
}

export function LoginPage() {
  const { data: viewer } = useViewer()
  const { data: config, isError, refetch, isFetching } = useAppConfig()
  const [params] = useSearchParams()
  const error = params.get('error')
  if (viewer) return <Navigate to={routes.dashboard} replace />
  const yandex = config?.auth.yandex
  const demo = config?.auth.demo
  return (
    <main className="entrance">
      <div className="cover-spread">
        <header className="book-cover">
          <PaperCorners />
          <Characters />
          <h1>Баланс</h1>
          <div className="book-swash" />
          <p>Задачи, календарь и&nbsp;бюджет семьи</p>
        </header>
        <section className="entry-leaf" aria-labelledby="access-title">
          <PaperCorners />
          <div className="entry-body">
            <h2 id="access-title">Вход</h2>
            {error && <p role="alert">{ERRORS[error] ?? 'Не удалось войти'}</p>}
            {yandex && <YandexLoginButton />}
            {yandex && demo && <div className="entry-divider">или</div>}
            {demo && <DemoLoginForm />}
            {isError ? (
              <div className="connection-error">
                <p role="alert">Не удалось загрузить способы входа</p>
                <Button variant="outline" disabled={isFetching} onClick={() => void refetch()}>
                  <RotateCcw />
                  Повторить подключение
                </Button>
              </div>
            ) : (
              !config && (
                <p className="checking-entry" role="status">
                  <Spinner />
                  Проверяем способы входа…
                </p>
              )
            )}
            {config && !yandex && !demo && (
              <p role="status">Вход временно недоступен. Обратитесь к администратору.</p>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
