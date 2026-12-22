import { useEffect, useRef } from 'react'
import { toast } from 'sonner'
import type { NotificationDTO } from '@balance/contracts'
import { showBrowserNotification } from './browser-notifications'
import { useOpenNotificationTask } from './use-open-notification-task'

/**
 * Показывает тост (и системное уведомление, если вкладка в фоне) для новых
 * непрочитанных уведомлений, появившихся после открытия приложения.
 */
export function useNewNotificationsToaster(data: NotificationDTO[] | undefined) {
  const openTask = useOpenNotificationTask()
  const seen = useRef<Set<string> | null>(null)

  useEffect(() => {
    if (!data) return
    if (seen.current === null) {
      seen.current = new Set(data.map((n) => n.id))
      return
    }
    const fresh = data.filter((n) => !n.read && !seen.current!.has(n.id))
    for (const n of fresh) {
      seen.current.add(n.id)
      const open = n.taskId ? () => openTask(n) : undefined
      toast(n.title, {
        id: n.id,
        description: n.body,
        duration: 12_000,
        action: open ? { label: 'Открыть задачу', onClick: open } : undefined,
      })
      showBrowserNotification(n.title, n.body, open)
    }
  }, [data, openTask])
}
