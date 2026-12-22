import { useEffect } from 'react'
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import type { FamilyGroupDTO, TaskDTO } from '@balance/contracts'
import { familyApi, familyKeys, useActiveGroupStore } from '@/entities/family-group'
import { taskApi, taskKeys, taskListQuery } from '@/entities/task'
import { isApiError } from '@/shared/api'
import { routes } from '@/shared/config'
import { Button } from '@/shared/ui/button'
import { LoadingTasks, TaskPlaceholder } from '@/widgets/task-list'

// При явном переходе показываем ошибку с повтором даже без подключения к сети.
const fresh = { staleTime: 0, retry: false, networkMode: 'always' } as const

// За время после напоминания задача могла сменить группу или исчезнуть.
async function findTask(client: QueryClient, id: string) {
  const lists = client.getQueriesData<TaskDTO[]>({ queryKey: taskKeys.all, type: 'inactive' })
  for (const [queryKey, tasks] of lists) {
    if (tasks?.some((task) => task.id === id)) client.removeQueries({ queryKey, exact: true })
  }
  const { groupId } = await taskApi.get(id)
  const groups = client.getQueryData<FamilyGroupDTO[]>(familyKeys.all)
  if (groupId && !groups?.some((group) => group.id === groupId)) {
    const updated = await client.fetchQuery({ queryKey: familyKeys.all, queryFn: familyApi.list, ...fresh })
    if (!updated.some((group) => group.id === groupId)) return null
  }
  const tasks = await client.fetchQuery({ ...taskListQuery('all', groupId), ...fresh })
  return tasks.find((task) => task.id === id) ?? null
}

export function OpenTask({ id }: { id: string }) {
  const client = useQueryClient()
  const setGroup = useActiveGroupStore((s) => s.setActiveGroupId)
  const navigate = useNavigate()
  const query = useQuery({
    queryKey: ['open-task', id],
    queryFn: () => findTask(client, id),
    gcTime: 0,
    ...fresh,
  })
  const task = query.data
  const missing = task === null || isApiError(query.error, 404) || isApiError(query.error, 403)
  useEffect(() => {
    // Участие в текущей семье могло закончиться на другом устройстве.
    if (missing) void client.invalidateQueries({ queryKey: familyKeys.all })
    if (!task) return
    setGroup(task.groupId)
    void navigate(routes.tasks, { replace: true, state: { openTaskId: task.id } })
  }, [client, missing, task, navigate, setGroup])

  if (query.isPending || task) return <LoadingTasks title="Открываем задачу…" />
  return (
    <TaskPlaceholder
      title={missing ? 'Задача недоступна' : 'Не удалось открыть задачу'}
      hint={
        missing
          ? 'Задачу удалили или у вас больше нет доступа.'
          : 'Проверьте соединение и попробуйте ещё раз.'
      }
    >
      {!missing && <Button onClick={() => void query.refetch()}>Повторить</Button>}
      <Button variant="outline" onClick={() => void navigate(routes.tasks, { replace: true })}>
        К списку задач
      </Button>
    </TaskPlaceholder>
  )
}
