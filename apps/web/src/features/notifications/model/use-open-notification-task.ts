import { useCallback } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import type { NotificationDTO } from '@balance/contracts'
import { routes } from '@/shared/config'
import { captureMotion } from '@/shared/lib/motion'
import { useMarkNotificationsRead } from './use-mark-read'

export function useOpenNotificationTask() {
  const navigate = useNavigate()
  const { mutateAsync: markRead } = useMarkNotificationsRead()
  return useCallback(
    (note: NotificationDTO) => {
      if (!note.taskId) return
      toast.dismiss(note.id)
      // Задержка или ошибка отметки о прочтении не должна задерживать переход.
      if (!note.read) {
        void markRead({ ids: [note.id] }).catch(() => {
          toast.error('Не удалось отметить уведомление прочитанным')
        })
      }
      void navigate(routes.tasks + '?' + new URLSearchParams({ open: note.taskId }), {
        viewTransition: captureMotion.matches,
      })
    },
    [markRead, navigate],
  )
}
