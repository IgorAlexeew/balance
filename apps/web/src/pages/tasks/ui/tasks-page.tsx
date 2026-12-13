import { useSearchParams } from 'react-router'
import { Plus } from '@/shared/ui/pen-icons'
import { TASK_FILTERS, type TaskDTO, type TaskFilter } from '@balance/contracts'
import { useActiveGroup } from '@/entities/family-group'
import { useTasks } from '@/entities/task'
import { TaskDialog } from '@/features/task-edit'
import { LoadingTasks, NotebookList, TaskPlaceholder, TaskWorkspace } from '@/widgets/task-list'
import { useDialogState } from '@/shared/lib/use-dialog-state'
import { Button } from '@/shared/ui/button'
import { PageHeading } from '@/shared/ui/notebook'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'

const filters: Record<TaskFilter, { label: string; title: string; hint: string }> = {
  all: {
    label: 'Все',
    title: 'Начните с одного дела',
    hint: 'К задаче можно добавить шаги и выделить время на каждый.',
  },
  todo: {
    label: 'Активные',
    title: 'Открытых задач нет',
    hint: 'Здесь будут дела, которые вы запланировали или уже начали.',
  },
  done: {
    label: 'Выполненные',
    title: 'Готовых задач пока нет',
    hint: 'Отметьте дело галочкой или завершите последний шаг.',
  },
  overdue: { label: 'Просроченные', title: 'Всё в срок', hint: 'Просроченных задач нет.' },
}

export function TasksPage() {
  const [params, setParams] = useSearchParams()
  const { groupId, group } = useActiveGroup()
  const filter = TASK_FILTERS.find((f) => f === params.get('filter')) ?? 'all'
  const dialog = useDialogState<TaskDTO>()
  const query = useTasks(filter, groupId)
  const tasks = query.data ?? []
  const create = () => dialog.openWith()

  return (
    <div className="task-index">
      <PageHeading title="Задачи" scope={groupId ? (group?.name ?? 'Задачи семьи') : 'Личные задачи'}>
        <Button onClick={create}>
          <Plus />
          Новая задача
        </Button>
      </PageHeading>
      <Tabs
        value={filter}
        onValueChange={(v) => setParams(v === 'all' ? {} : { filter: v }, { replace: true })}
      >
        <TabsList aria-label="Статус задач">
          {TASK_FILTERS.map((f) => (
            <TabsTrigger key={f} value={f}>
              {filters[f].label}
            </TabsTrigger>
          ))}
        </TabsList>
        {TASK_FILTERS.map((f) => (
          <TabsContent key={f} value={f} aria-busy={f === filter && query.isFetching}>
            {f === filter &&
              (query.isError ? (
                <TaskPlaceholder title="Задачи не загрузились" hint={query.error.message}>
                  <Button variant="outline" onClick={() => void query.refetch()}>
                    Повторить
                  </Button>
                </TaskPlaceholder>
              ) : query.isPending ? (
                <LoadingTasks />
              ) : tasks.length === 0 ? (
                <TaskPlaceholder {...filters[f]} checked={f === 'overdue'}>
                  {(f === 'all' || f === 'todo') && (
                    <Button variant="outline" onClick={create}>
                      <Plus />
                      Создать задачу
                    </Button>
                  )}
                </TaskPlaceholder>
              ) : (
                <NotebookList key={groupId ?? 'personal'} tasks={tasks} onEdit={dialog.openWith} />
              ))}
          </TabsContent>
        ))}
      </Tabs>
      <TaskWorkspace />
      <TaskDialog key={dialog.key} open={dialog.open} onOpenChange={dialog.setOpen} task={dialog.target} />
    </div>
  )
}
