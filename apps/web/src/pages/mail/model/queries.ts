import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useViewer } from '@/entities/session'
import { mailApi } from '../api/mail-api'

export const mailKey = ['mail'] as const

export function useMail() {
  const { data: viewer } = useViewer()
  return useQuery({
    queryKey: [...mailKey, viewer?.id],
    queryFn: mailApi.list,
    enabled: !!viewer,
    gcTime: 0,
    refetchInterval: ({ state: { data } }) => {
      if (!data?.mailboxes.length) return false
      return data.mailboxes.some((box) => box.messages.some((m) => m.status === 'pending')) ? 5000 : 30_000
    },
  })
}

export function useMailAction(action: () => Promise<unknown>, success: string) {
  const cache = useQueryClient()
  return useMutation({
    mutationFn: action,
    onSuccess: () => {
      toast.success(success)
    },
    onError: (error) => {
      toast.error(error.message)
    },
    onSettled: () => cache.invalidateQueries({ queryKey: mailKey }),
  })
}
