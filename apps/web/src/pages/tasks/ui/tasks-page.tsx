import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useIsFetching } from '@tanstack/react-query'
import { useLocation, useSearchParams } from 'react-router'
import { Plus } from '@/shared/ui/pen-icons'
import { TASK_FILTERS, type TaskDTO, type TaskFilter } from '@balance/contracts'
import { useActiveGroup } from '@/entities/family-group'
import { findTasks, taskKeys, useTasks } from '@/entities/task'
import { TaskDialog } from '@/features/task-edit'
import { LoadingTasks, NotebookList, TaskPlaceholder, TaskWorkspace } from '@/widgets/task-list'
import { animateUnlessReduced } from '@/shared/lib/motion'
import { dialogTriggerProps, useDialogState } from '@/shared/lib/use-dialog-state'
import { Button } from '@/shared/ui/button'
import { PageHeading } from '@/shared/ui/notebook'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { useMediaQuery } from '@/shared/lib/use-media-query'
import { TaskMark } from './task-mark'
import { OpenTask } from './open-task'
import { NotebookSearch } from '@/shared/ui/notebook-search'
import { useTaskFilter } from './use-task-filter'

const wideIndex = window.matchMedia('(min-width: 965px)')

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

// Radix keeps the outgoing panel for its last brush stroke. Keep its own query and focus targets
// separate from the incoming list, even if a different filter is chosen before the response arrives.
function TaskResults({
  filter,
  groupId,
  onEdit,
  onReady,
  search,
  clearSearch,
}: {
  search: string
  clearSearch: () => void
  onReady?: () => void
  filter: TaskFilter
  groupId: string | null
  onEdit: (task?: TaskDTO) => void
}) {
  const query = useTasks(filter, groupId)
  const { state } = useLocation()
  const [openTaskId, setOpenTaskId] = useState<string | undefined>(state?.openTaskId)
  useLayoutEffect(() => {
    if (!query.isPending) onReady?.()
  }, [onReady, query.isPending])
  useLayoutEffect(() => {
    if (!openTaskId || !query.isSuccess) return
    // Дождаться прокрутки страницы при переходе. Поиск и возврат из таймера сохраняют свой фокус.
    const frame = requestAnimationFrame(() => {
      const cover = document.querySelector<HTMLButtonElement>(
        '[data-task-id="' + CSS.escape(openTaskId) + '"] .task-cover',
      )
      cover?.focus({ preventScroll: true })
      cover?.scrollIntoView({ block: 'center', behavior: 'instant' })
      setOpenTaskId(undefined)
    })
    return () => cancelAnimationFrame(frame)
  }, [openTaskId, query.isSuccess])

  if (query.isError)
    return (
      <TaskPlaceholder title="Задачи не загрузились" hint={query.error.message}>
        <Button variant="outline" onClick={() => void query.refetch()}>
          Повторить
        </Button>
      </TaskPlaceholder>
    )
  if (query.isPending) return <LoadingTasks />
  const { tasks, matchingSteps } = findTasks(query.data, search)
  if (tasks.length) {
    return (
      <>
        {search && (
          <p className="sr-only" role="status">
            Найдено задач — {tasks.length}
          </p>
        )}
        <NotebookList tasks={tasks} matchingSteps={matchingSteps} onEdit={onEdit} openTaskId={openTaskId} />
      </>
    )
  }
  if (search)
    return (
      <TaskPlaceholder
        scene="missing"
        title="Совпадений нет"
        hint={
          filter === 'all'
            ? 'Проверьте название задачи или подзадачи.'
            : 'Попробуйте другое слово или выберите «Все».'
        }
      >
        <Button variant="outline" onClick={clearSearch}>
          Очистить поиск
        </Button>
      </TaskPlaceholder>
    )

  return (
    <TaskPlaceholder {...filters[filter]} scene={filter}>
      {(filter === 'all' || filter === 'todo') && (
        <Button {...dialogTriggerProps} variant="outline" onClick={() => onEdit()}>
          <Plus />
          Создать задачу
        </Button>
      )}
    </TaskPlaceholder>
  )
}

export function TasksPage() {
  const { groupId, group } = useActiveGroup()
  const [params] = useSearchParams()
  const open = params.get('open')
  if (open) return <OpenTask id={open} />
  return (
    <TaskIndex
      key={groupId}
      groupId={groupId}
      scope={groupId ? (group?.name ?? 'Задачи семьи') : 'Личные задачи'}
    />
  )
}

function TaskIndex({ groupId, scope }: { groupId: string | null; scope: string }) {
  const { filter, select } = useTaskFilter()
  const wide = useMediaQuery(wideIndex)
  const [search, setSearch] = useState('')
  const clearSearch = () => {
    setSearch('')
    document.getElementById('find-task')?.focus()
  }
  const busy = useIsFetching({ queryKey: taskKeys.list(filter, groupId ?? 'personal') }) > 0
  const dialog = useDialogState<TaskDTO>()
  const create = () => dialog.openWith()
  const results = useRef<HTMLDivElement>(null)

  const revealResults = useCallback(() => {
    const box = results.current
    if (!box?.style.height) return
    const from = parseFloat(box.style.height)
    box.style.height = ''
    const to = box.getBoundingClientRect().height
    if (Math.abs(to - from) < 1) return
    // Let the old ink start fading before moving the lower edge of the page.
    animateUnlessReduced(
      box,
      { height: [from + 'px', to + 'px'], overflow: ['clip', 'clip'] },
      {
        delay: 75,
        fill: 'backwards',
        duration: 310,
        easing: 'cubic-bezier(0.27, 0.58, 0.24, 1)',
      },
    )
  }, [])

  function changeFilter(value: string) {
    // Capture even a half-drawn page before switching. Its contents always stay at 1:1.
    const box = results.current
    if (box) {
      box.dataset.from = box.querySelector('[role=tabpanel]:not([inert]) > .blank-tasks') ? 'sketch' : 'list'
      box.style.height = matchMedia('(prefers-reduced-motion: reduce)').matches
        ? ''
        : box.getBoundingClientRect().height + 'px'
      box.getAnimations().forEach((animation) => animation.cancel())
    }
    select(value)
  }

  return (
    <div className="task-index">
      <PageHeading title="Задачи" scope={scope}>
        <Button {...dialogTriggerProps} onClick={create}>
          <Plus />
          Новая задача
        </Button>
      </PageHeading>
      <Tabs value={filter} onValueChange={changeFilter} orientation={wide ? 'vertical' : 'horizontal'}>
        <div className="task-guide">
          <NotebookSearch
            id="find-task"
            value={search}
            change={setSearch}
            placeholder="Поиск по задачам"
            label="Поиск по задачам и подзадачам"
          />
          <TabsList aria-label="Статус задач">
            {TASK_FILTERS.map((f) => (
              <TabsTrigger key={f} value={f} mark={<TaskMark status={f} />}>
                {filters[f].label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <div
          ref={results}
          className="task-results"
          onFocusCapture={(event) => {
            if (event.target.matches(':focus-visible')) {
              event.currentTarget.getAnimations().forEach((animation) => animation.cancel())
            }
          }}
        >
          {TASK_FILTERS.map((f) => (
            <TabsContent key={f} value={f} inert={f !== filter} aria-busy={f === filter && busy}>
              <TaskResults
                onReady={f === filter ? revealResults : undefined}
                search={search.trim()}
                clearSearch={clearSearch}
                filter={f}
                groupId={groupId}
                onEdit={dialog.openWith}
              />
            </TabsContent>
          ))}
        </div>
      </Tabs>
      <TaskWorkspace />
      <TaskDialog key={dialog.key} open={dialog.open} onOpenChange={dialog.setOpen} task={dialog.target} />
    </div>
  )
}
