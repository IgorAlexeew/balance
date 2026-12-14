import { Button } from '@/shared/ui/button'
import { startYandexLogin } from '../model/use-auth-actions'

export function YandexLoginButton({ disabled }: { disabled?: boolean }) {
  return (
    <Button
      size="lg"
      type="button"
      className="yandex-login"
      variant="outline"
      onClick={startYandexLogin}
      disabled={disabled}
    >
      <span className="yandex-initial" aria-hidden="true">
        Я
      </span>
      Войти через Яндекс ID
    </Button>
  )
}
