import { Disclosure } from '@/shared/ui/disclosure'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { format, parseISO } from 'date-fns'
import { Trash2, ChevronRight } from '@/shared/ui/pen-icons'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { EVENT_COLORS, type CalendarEventDTO, type EventCreateInput } from '@balance/contracts'
import { EVENT_COLOR_CLASSES, eventApi, eventKeys } from '@/entities/event'
import { useActiveGroup } from '@/entities/family-group'
import { BrushLabel } from '@/shared/ui/paper-surface'
import { Button, SubmitButton } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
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
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Spinner } from '@/shared/ui/spinner'
import { Switch } from '@/shared/ui/switch'
import { Textarea } from '@/shared/ui/textarea'
import { EventPalette } from './event-palette'

/** «Весь день» храним как локальные 00:00 — 23:59 соответствующих дат */
function toRange(v: { allDay: boolean; start: string; end: string }) {
  const start = v.allDay ? new Date(`${v.start.slice(0, 10)}T00:00`) : new Date(v.start)
  const end = v.allDay ? new Date(`${v.end.slice(0, 10)}T23:59`) : new Date(v.end)
  return { start, end }
}

const formSchema = z
  .object({
    title: z.string().trim().min(1, 'Введите название события').max(200),
    description: z.string().max(2000),
    allDay: z.boolean(),
    color: z.enum(EVENT_COLORS),
    start: z.string().min(1, 'Укажите начало'),
    end: z.string().min(1, 'Укажите окончание'),
  })
  .refine(
    (v) => {
      const { start, end } = toRange(v)
      return end.getTime() > start.getTime()
    },
    { path: ['end'], message: 'Окончание должно быть позже начала' },
  )
type FormValues = z.infer<typeof formSchema>

const LOCAL_DT = "yyyy-MM-dd'T'HH:mm"

function defaults(event: CalendarEventDTO | null, defaultDate: Date | null): FormValues {
  if (event) {
    return {
      title: event.title,
      description: event.description ?? '',
      allDay: event.allDay,
      color: event.color,
      start: format(parseISO(event.start), LOCAL_DT),
      end: format(parseISO(event.end), LOCAL_DT),
    }
  }
  const day = format(defaultDate ?? new Date(), 'yyyy-MM-dd')
  return {
    title: '',
    description: '',
    allDay: false,
    color: 'emerald',
    start: `${day}T18:00`,
    end: `${day}T19:00`,
  }
}

export function EventDialog({
  open,
  onOpenChange,
  event,
  defaultDate,
  draft,
}: {
  draft?: {
    groupId: string | null
    values: Pick<FormValues, 'title' | 'start' | 'end' | 'allDay'>
    create: typeof eventApi.create | null
  }
  open: boolean
  onOpenChange: (open: boolean) => void
  event: CalendarEventDTO | null
  defaultDate: Date | null
}) {
  const queryClient = useQueryClient()
  const { groupId: activeGroupId, groups } = useActiveGroup()
  const groupId = event ? event.groupId : draft ? draft.groupId : activeGroupId
  const preview = draft?.create === null
  const group = groups.find((g) => g.id === groupId)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { ...defaults(event, defaultDate), ...(!event && draft?.values) },
  })
  const allDay = useWatch({ control: form.control, name: 'allDay' })

  const color = useWatch({ control: form.control, name: 'color' })
  const failure = useDialogError()
  const save = useMutation({
    mutationFn: ({ groupId: targetGroupId, ...input }: EventCreateInput) =>
      event
        ? eventApi.update(event.id, input)
        : (draft?.create ?? eventApi.create)({ ...input, groupId: targetGroupId }),
    onSuccess: () => {
      toast.success(event ? 'Событие обновлено' : 'Событие создано')
      onOpenChange(false)
      void queryClient.invalidateQueries({ queryKey: eventKeys.all })
    },
    onError: failure.onError,
    onMutate: failure.onMutate,
  })

  const remove = useMutation({
    mutationFn: () => eventApi.remove(event!.id),
    onSuccess: () => {
      toast.success('Событие удалено')
      onOpenChange(false)
      void queryClient.invalidateQueries({ queryKey: eventKeys.all })
    },
    onError: failure.onError,
    onMutate: failure.onMutate,
  })

  const busy = save.isPending || remove.isPending
  const submit = (v: FormValues) => {
    if (busy || preview) return
    const { start, end } = toRange(v)
    save.mutate({
      title: v.title.trim(),
      description: v.description.trim() || null,
      start: start.toISOString(),
      end: end.toISOString(),
      allDay: v.allDay,
      color: v.color,
      groupId,
    })
  }

  const dateField = (name: 'start' | 'end', label: string) => (
    <Controller
      name={name}
      control={form.control}
      render={({ field, fieldState }) => {
        const change = (value: string) => {
          field.onChange(value)
          if (name === 'start' && form.getFieldState('end').invalid) void form.trigger('end')
        }
        return (
          <Field className="event-range" data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={`event-${name}`}>
              <svg
                aria-hidden="true"
                className="event-pin"
                viewBox="0 0 20 20"
                fill="none"
                strokeLinecap="round"
              >
                <path d="M12 3.2C3 1 1 13 7 16c8 4 14-9 5-13L9 2.8" stroke="currentColor" strokeWidth="2.1" />
                <path d="m10 10 .2 .1" stroke="currentColor" strokeWidth="5.1" />
              </svg>
              {label}
            </FieldLabel>
            <DateTimePicker
              hideTime={allDay}
              id={`event-${name}`}
              ref={field.ref}
              value={field.value}
              onChange={change}
              timeLabel={name === 'start' ? 'Время начала' : 'Время окончания'}
              defaultTime={allDay ? '00:00' : name === 'start' ? '18:00' : '19:00'}
              invalid={fieldState.invalid}
              descriptionId={fieldState.invalid ? 'event-' + name + '-error' : undefined}
            />
            <FieldError id={'event-' + name + '-error'} errors={[fieldState.error]} />
          </Field>
        )
      }}
    />
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="event-editor sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{event ? 'Изменить событие' : 'Новое событие'}</DialogTitle>
          <DialogDescription>
            {groupId
              ? 'Событие увидят все участники группы' + (group ? ' «' + group.name + '»' : '') + '.'
              : 'Видно только вам.'}
          </DialogDescription>
        </DialogHeader>

        <form noValidate aria-busy={busy} onSubmit={form.handleSubmit(submit)}>
          <FieldGroup inert={busy}>
            <Controller
              name="title"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="event-title">Название</FieldLabel>
                  <span className="event-title-line">
                    <i
                      className="event-slash"
                      aria-hidden="true"
                      style={{ backgroundColor: EVENT_COLOR_CLASSES[color].hex }}
                    />
                    <Input
                      {...field}
                      id="event-title"
                      required
                      maxLength={200}
                      placeholder="Например, ужин с семьёй"
                      aria-invalid={fieldState.invalid}
                      aria-describedby={fieldState.invalid ? 'event-title-error' : undefined}
                      autoFocus
                    />
                  </span>
                  <FieldError id="event-title-error" errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              name="allDay"
              control={form.control}
              render={({ field }) => (
                <Field orientation="horizontal" className="event-length">
                  <FieldLabel htmlFor="event-all-day" className="flex-1 cursor-pointer">
                    <svg
                      className="event-sun"
                      viewBox="0 0 34 31"
                      fill="none"
                      aria-hidden="true"
                      stroke="#996112"
                      strokeLinecap="round"
                      strokeWidth="2.25"
                    >
                      <path stroke="#b17419" fill="#ffdd74" d="M8 22C6 3 28 6 26 22Z" />
                      <path d="M4 23q12-.7 26-.2M11 27l9 .1" stroke="#155779" />
                      <path d="M12 18q0-4 4-5" stroke="white" />
                      <g className="daylight" stroke="#e89917">
                        <path pathLength="1" d="M17 6V1.6" />
                        <path pathLength="1" d="m10 8-3-3" />
                        <path pathLength="1" d="m24 8 3-3" />
                        <path pathLength="1" d="m5 15-3-1" />
                        <path pathLength="1" d="m29 15 3-1" />
                      </g>
                    </svg>
                    Весь день
                  </FieldLabel>
                  <Switch
                    id="event-all-day"
                    checked={field.value}
                    onCheckedChange={(value) => {
                      field.onChange(value)
                      if (form.getFieldState('end').invalid) void form.trigger('end')
                    }}
                  />
                </Field>
              )}
            />

            <div className="event-hours">
              {dateField('start', 'Начало')}
              {dateField('end', 'Окончание')}
            </div>

            <Controller
              name="color"
              control={form.control}
              render={({ field }) => <EventPalette color={field.value} onChange={field.onChange} />}
            />

            <Disclosure className="event-description" open={!!event?.description}>
              <summary>
                <ChevronRight />
                <BrushLabel>Описание</BrushLabel>
              </summary>
              <Controller
                name="description"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <Textarea
                      {...field}
                      id="event-description"
                      aria-label="Описание"
                      rows={2}
                      maxLength={2000}
                      placeholder="Например, что взять с собой"
                    />
                  </Field>
                )}
              />
            </Disclosure>
          </FieldGroup>

          <DialogFooter>
            {failure.message}
            {event && (
              <ConfirmDialog
                title="Удалить событие?"
                description={`Событие «${event.title}» будет удалено безвозвратно.`}
                onConfirm={() => remove.mutate()}
                trigger={
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-destructive sm:mr-auto"
                    disabled={busy}
                  >
                    {remove.isPending ? <Spinner /> : <Trash2 className="size-4" />}
                    Удалить
                  </Button>
                }
              />
            )}
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              Отмена
            </Button>
            <SubmitButton busy={busy} disabled={preview}>
              {save.isPending && <Spinner />}
              {preview ? 'Только просмотр' : event ? 'Сохранить' : 'Создать'}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
