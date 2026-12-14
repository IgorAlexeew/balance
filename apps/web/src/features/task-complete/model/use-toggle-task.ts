import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { TaskDTO } from '@balance/contracts'
import { taskApi, taskKeys } from '@/entities/task'

export function useToggleTask(task: TaskDTO, onError: (error: Error) => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => taskApi.update(task.id, { status: task.status === 'done' ? 'todo' : 'done' }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: taskKeys.all }),
    onError,
  })
}
