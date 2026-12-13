import { BellRing, Check } from '@/shared/ui/pen-icons'
import { useState } from 'react'
import { Button } from '@/shared/ui/button'
import { useBrowserNotificationPermission } from '../model/browser-notifications'

/** Only an explicit press can start the browser's permission prompt. */
export function EnableBrowserNotifications() {
  const { permission, request } = useBrowserNotificationPermission()
  const [failed, setFailed] = useState(false)
  const [asking, setAsking] = useState(false)
  if (permission === 'unsupported') return null
  return (
    <div className="notice-permission">
      {permission === 'granted' ? (
        <span>
          <Check />
          Уведомления в браузере включены
        </span>
      ) : permission === 'denied' ? (
        <p>Браузер блокирует уведомления. Их можно включить в настройках сайта.</p>
      ) : (
        <Button
          variant="outline"
          size="sm"
          disabled={asking}
          onClick={async () => {
            setAsking(true)
            setFailed(false)
            try {
              await request()
            } catch {
              setFailed(true)
            } finally {
              setAsking(false)
            }
          }}
        >
          <BellRing /> Уведомления в браузере
        </Button>
      )}
      {failed && <p role="alert">Не удалось запросить разрешение</p>}
    </div>
  )
}
