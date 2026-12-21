import { Disclosure } from '@/shared/ui/disclosure'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronRight, User, Users } from '@/shared/ui/pen-icons'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { TASK_PRIORITIES } from '@balance/contracts'
import type { TaskCreateInput, TaskDTO, TaskPriority } from '@balance/contracts'
import { useActiveGroup } from '@/entities/family-group'
import { PRIORITY_LABELS, taskApi, taskKeys } from '@/entities/task'
import { todayLocalDate } from '@/shared/lib/format'
import { Button, SubmitButton } from '@/shared/ui/button'
import { DateTimePicker } from '@/shared/ui/date-picker'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  useDialogError,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { BrushLabel } from '@/shared/ui/paper-surface'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { Spinner } from '@/shared/ui/spinner'
import { Textarea } from '@/shared/ui/textarea'
import {
  NO_ASSIGNEE,
  taskFormDefaults,
  taskFormSchema,
  toTaskInput,
  type TaskFormValues,
} from '../model/task-form'

import { TaskReminder } from './task-reminder'
import { TaskSteps } from './task-steps'
import { TaskSketch } from './task-sketch'

const priorityHatch = {
  low: 'm9 10 2.4-4.1',
  medium: 'M8 10.1 10.5 6m.7 4.5 2.2-4',
  high: 'M8 10.1 10.6 6m.5 4.5 2.5-4m.5 4.8 2.3-4',
}
function PriorityFlag({ priority }: { priority: TaskPriority }) {
  return (
    <svg className="priority-flag" data-priority={priority} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4.6 3.5c5.8-3.4 9.4 3.6 17 0l-2.6 5 2.3 5.2c-7.3 2.5-10.1-3.2-15.8.2Z"
        fill="currentColor"
        stroke="#264d60"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M4.6 3.5 6 21" fill="none" stroke="#264d60" strokeWidth="2.25" strokeLinecap="round" />
      {priority === 'urgent' ? (
        <path d="M12.3 6.4 12.2 9m-.2 2.3v.1" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d={priorityHatch[priority]} stroke="#fffefa" strokeWidth="1.3" strokeLinecap="round" />
      )}
    </svg>
  )
}

/**
 * Создание и редактирование задачи. Форма инициализируется при монтировании —
 * родитель пересоздаёт диалог через key при каждом открытии.
 */
export function TaskDialog({
  open,
  onOpenChange,
  task,
  today = false,
  draft,
}: {
  today?: boolean
  draft?: {
    groupId: string | null
    values: Pick<TaskFormValues, 'title' | 'deadline'>
    create: typeof taskApi.create | null
  }
  open: boolean
  onOpenChange: (open: boolean) => void
  task: TaskDTO | null
}) {
  const queryClient = useQueryClient()
  const { groupId: activeGroupId, groups } = useActiveGroup()
  const groupId = task ? task.groupId : draft ? draft.groupId : activeGroupId
  const preview = draft?.create === null
  const group = groups.find((g) => g.id === groupId)
  const members = group?.members ?? []

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      ...taskFormDefaults(task),
      ...(!task && today ? { deadline: todayLocalDate() + 'T23:59' } : {}),
      ...(!task && draft?.values),
    },
  })

  const [showOptions, setShowOptions] = useState(Boolean(task))
  const assigneeId = useWatch({ control: form.control, name: 'assigneeId' })

  const failure = useDialogError()
  const save = useMutation({
    mutationFn: (input: TaskCreateInput) =>
      task ? taskApi.update(task.id, input) : (draft?.create ?? taskApi.create)(input),
    onSuccess: () => {
      // A receipt written on the cover should scroll away with its title.
      // An edit made further down the list still needs a visible confirmation.
      toast.success(task ? 'Задача обновлена' : 'Задача создана', {
        className: today && window.scrollY === 0 ? 'cover-receipt' : undefined,
      })
      onOpenChange(false)
      void queryClient.invalidateQueries({ queryKey: taskKeys.all })
    },
    onError: failure.onError,
    onMutate: failure.onMutate,
  })

  const assigneeOptions = [
    { value: NO_ASSIGNEE, label: 'Не назначен' },
    ...members.map((m) => ({ value: m.userId, label: m.name ?? 'Участник' })),
  ]
  if (assigneeId !== NO_ASSIGNEE && !members.some((m) => m.userId === assigneeId)) {
    assigneeOptions.push({ value: assigneeId, label: task?.assigneeName ?? 'Исполнитель' })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="task-editor">
        <DialogHeader className="task-heading">
          <TaskSketch />
          <DialogTitle>{task ? 'Правка задачи' : 'Новая задача'}</DialogTitle>
          <DialogDescription className="task-scope">
            {groupId ? (
              <>
                <Users />
                <span>Видна всей группе</span>
                {group && <span className="task-group-name">«{group.name}»</span>}
              </>
            ) : (
              <>
                <User />
                Видна только вам
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <form
          noValidate
          onSubmit={form.handleSubmit(
            (v) => {
              if (!save.isPending && !preview) save.mutate(toTaskInput(v, groupId))
            },
            (errors) => {
              if (errors.reminder || errors.description) setShowOptions(true)
            },
          )}
          className="grid gap-4"
        >
          <FieldGroup className="gap-4">
            <Controller
              name="title"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="task-title">Название</FieldLabel>
                  <Input
                    {...field}
                    id="task-title"
                    maxLength={200}
                    placeholder="Оплатить квитанцию"
                    aria-invalid={fieldState.invalid}
                    aria-describedby={fieldState.invalid ? 'task-title-error' : undefined}
                    autoFocus
                  />
                  <FieldError id="task-title-error" errors={[fieldState.error]} />
                </Field>
              )}
            />

            {!task && <TaskSteps form={form} />}
            <Controller
              name="deadline"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="task-deadline">Срок</FieldLabel>
                  <DateTimePicker
                    id="task-deadline"
                    ref={field.ref}
                    timeLabel="Время срока"
                    descriptionId={fieldState.invalid ? 'task-deadline-error' : undefined}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Выбрать дату"
                    defaultTime="18:00"
                    invalid={fieldState.invalid}
                    clearable
                  />
                  <FieldError id="task-deadline-error" errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Disclosure
              className="more-task-options"
              open={showOptions}
              onToggle={(event) => setShowOptions(event.currentTarget.open)}
            >
              <summary>
                <ChevronRight />
                <BrushLabel>Описание, приоритет{groupId ? ', исполнитель' : ''} и напоминание</BrushLabel>
              </summary>
              <FieldGroup className="gap-4 mt-4">
                <Controller
                  name="description"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="task-description">Описание</FieldLabel>
                      <Textarea
                        {...field}
                        id="task-description"
                        rows={2}
                        maxLength={2000}
                        placeholder="Необязательно"
                        aria-invalid={fieldState.invalid}
                        aria-describedby={fieldState.invalid ? 'task-description-error' : undefined}
                      />
                      <FieldError id="task-description-error" errors={[fieldState.error]} />
                    </Field>
                  )}
                />

                <div className={groupId ? 'grid gap-4 sm:grid-cols-2' : 'grid gap-4'}>
                  <Controller
                    name="priority"
                    control={form.control}
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor="task-priority">Приоритет</FieldLabel>
                        <Select value={field.value} onValueChange={(v) => field.onChange(v as TaskPriority)}>
                          <SelectTrigger id="task-priority" className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent aria-label="Приоритет">
                            {TASK_PRIORITIES.map((p) => (
                              <SelectItem key={p} value={p} textValue={PRIORITY_LABELS[p]}>
                                <PriorityFlag priority={p} />
                                {PRIORITY_LABELS[p]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                    )}
                  />
                  {groupId && (
                    <Controller
                      name="assigneeId"
                      control={form.control}
                      render={({ field }) => (
                        <Field>
                          <FieldLabel htmlFor="task-assignee">Исполнитель</FieldLabel>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <SelectTrigger
                              id="task-assignee"
                              aria-describedby="assignee-reminder"
                              className="w-full"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent aria-label="Исполнитель">
                              {assigneeOptions.map((o) => (
                                <SelectItem key={o.value} value={o.value}>
                                  {o.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FieldDescription id="assignee-reminder">
                            Напоминание придёт исполнителю
                          </FieldDescription>
                        </Field>
                      )}
                    />
                  )}
                </div>

                <TaskReminder form={form} />
              </FieldGroup>
            </Disclosure>
          </FieldGroup>

          <DialogFooter>
            {failure.message}
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={save.isPending}
            >
              Отмена
            </Button>
            <SubmitButton busy={save.isPending} disabled={preview}>
              {save.isPending && <Spinner />}
              {preview ? 'Только просмотр' : task ? 'Сохранить' : 'Создать'}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
