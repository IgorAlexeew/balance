import { useMutation, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, TrendingDown, TrendingUp } from '@/shared/ui/pen-icons'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { MAX_AMOUNT_KOPECKS, TRANSACTION_TYPES, type TransactionDTO } from '@balance/contracts'
import { useActiveGroup } from '@/entities/family-group'
import {
  CategoryChip,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  invalidateBudget,
  transactionApi,
} from '@/entities/transaction'
import { PaperSurface } from '@/shared/ui/paper-surface'
import { formatMoney, kopecksToInput, parseRublesToKopecks, todayLocalDate } from '@/shared/lib/format'
import { Button, SubmitButton } from '@/shared/ui/button'
import { DatePicker } from '@/shared/ui/date-picker'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { Spinner } from '@/shared/ui/spinner'
import { Textarea } from '@/shared/ui/textarea'
import { usePenStroke } from '@/shared/ui/use-pen-stroke'
import { CashSketch } from './cash-sketch'

const formSchema = z.object({
  type: z.enum(TRANSACTION_TYPES),
  amount: z
    .string()
    .refine(
      (v) => parseRublesToKopecks(v) !== null,
      'Введите сумму больше нуля, до двух знаков после запятой',
    )
    .refine(
      (v) => (parseRublesToKopecks(v) ?? 0) <= MAX_AMOUNT_KOPECKS,
      'Максимальная сумма — ' + formatMoney(MAX_AMOUNT_KOPECKS),
    ),
  category: z.string().min(1, 'Выберите категорию'),
  description: z.string().max(500),
  date: z.string().min(1, 'Укажите дату'),
})
type FormValues = z.infer<typeof formSchema>

const categoriesByType = { expense: EXPENSE_CATEGORIES, income: INCOME_CATEGORIES }

const TYPE_OPTIONS = [
  {
    value: 'expense',
    label: 'Расход',
    icon: TrendingDown,
  },
  {
    value: 'income',
    label: 'Доход',
    icon: TrendingUp,
  },
] as const

function KindSwipe({ selected }: { selected: boolean }) {
  const stroke = usePenStroke(selected)
  return (
    <svg className="kind-swipe" aria-hidden="true" viewBox="0 0 240 48" preserveAspectRatio="none">
      <path {...stroke} transform="skewX(-11)" d="M0 25Q72 22 120 24T251 23" />
    </svg>
  )
}

export function TransactionDialog({
  open,
  onOpenChange,
  transaction,
  onSaved,
  draft,
}: {
  draft?: {
    groupId: string | null
    values: FormValues
    create: typeof transactionApi.create | null
  }
  open: boolean
  onOpenChange: (open: boolean) => void
  transaction: TransactionDTO | null
  onSaved?: (saved: TransactionDTO) => void
}) {
  const { groupId: activeGroupId, groups } = useActiveGroup()
  const groupId = transaction ? transaction.groupId : draft ? draft.groupId : activeGroupId
  const group = groups.find((g) => g.id === groupId)
  const preview = draft?.create === null
  const queryClient = useQueryClient()

  // Родитель пересоздаёт диалог через key при каждом открытии
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: transaction?.type ?? 'expense',
      amount: transaction ? kopecksToInput(transaction.amount) : '',
      category: transaction?.category ?? '',
      description: transaction?.description ?? '',
      date: transaction?.date ?? todayLocalDate(),
      ...(!transaction && draft?.values),
    },
  })
  const type = useWatch({ control: form.control, name: 'type' })
  const categories = categoriesByType[type]

  const failure = useDialogError()
  const save = useMutation({
    mutationFn: (v: FormValues) => {
      const input = {
        type: v.type,
        amount: parseRublesToKopecks(v.amount)!,
        category: v.category,
        description: v.description.trim() || null,
        date: v.date,
      }
      return transaction
        ? transactionApi.update(transaction.id, input)
        : (draft?.create ?? transactionApi.create)({ ...input, groupId })
    },
    onSuccess: (saved) => {
      toast.success(transaction ? 'Запись обновлена' : 'Запись добавлена')
      invalidateBudget(queryClient)
      onSaved?.(saved)
      onOpenChange(false)
    },
    onError: failure.onError,
    onMutate: failure.onMutate,
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tx-editor sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{transaction ? 'Редактировать запись' : 'Новая запись'}</DialogTitle>
          <DialogDescription>
            {groupId ? (group ? 'Бюджет группы «' + group.name + '»' : 'Общий бюджет') : 'Личный бюджет'}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          aria-busy={save.isPending}
          onSubmit={form.handleSubmit((v) => {
            if (!save.isPending && !preview) save.mutate(v)
          })}
          className="grid gap-4"
        >
          <FieldGroup inert={save.isPending}>
            <Controller
              name="type"
              control={form.control}
              render={({ field }) => (
                <div className="entry-type" role="group" aria-label="Тип операции">
                  {TYPE_OPTIONS.map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      aria-pressed={field.value === o.value}
                      onClick={() => {
                        if (field.value === o.value) return
                        field.onChange(o.value)
                        const list = categoriesByType[o.value]
                        if (!list.some((c) => c.name === form.getValues('category')))
                          form.setValue('category', '')
                      }}
                      className="choice-ink"
                      data-type={o.value}
                    >
                      <PaperSurface seed={o.value} />
                      <KindSwipe selected={field.value === o.value} />
                      <o.icon className="size-4" />
                      {o.label}
                      <Check className="size-4" />
                    </button>
                  ))}
                </div>
              )}
            />

            <div className="entry-figures">
              <Controller
                name="amount"
                control={form.control}
                render={({ field, fieldState }) => {
                  const value = parseRublesToKopecks(field.value)
                  return (
                    <Field className="entry-amount" data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="tx-amount">Сумма, ₽</FieldLabel>
                      <CashSketch filled={value !== null && value <= MAX_AMOUNT_KOPECKS} />
                      <Input
                        {...field}
                        id="tx-amount"
                        data-long={field.value.length > 9}
                        aria-describedby={fieldState.invalid ? 'tx-amount-error' : undefined}
                        inputMode="decimal"
                        placeholder="0"
                        autoComplete="off"
                        aria-invalid={fieldState.invalid}
                        autoFocus
                      />
                      <FieldError id="tx-amount-error" errors={[fieldState.error]} />
                    </Field>
                  )
                }}
              />
              <Controller
                name="date"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="tx-date">Дата</FieldLabel>
                    <DatePicker
                      id="tx-date"
                      ref={field.ref}
                      descriptionId={fieldState.invalid ? 'tx-date-error' : undefined}
                      value={field.value}
                      onChange={field.onChange}
                      invalid={fieldState.invalid}
                    />
                    <FieldError id="tx-date-error" errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                name="category"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="tx-category">Категория</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger
                        id="tx-category"
                        ref={field.ref}
                        onBlur={field.onBlur}
                        aria-invalid={fieldState.invalid}
                        aria-describedby={fieldState.invalid ? 'tx-category-error' : undefined}
                      >
                        <SelectValue placeholder="Выберите категорию" />
                      </SelectTrigger>
                      <SelectContent className="entry-categories" aria-label="Категория" align="start">
                        {transaction &&
                          transaction.type === type &&
                          !categories.some((c) => c.name === transaction.category) && (
                            <SelectItem value={transaction.category}>
                              <CategoryChip category={transaction.category} />
                            </SelectItem>
                          )}
                        {categories.map(({ name }) => (
                          <SelectItem key={name} value={name} textValue={name}>
                            <CategoryChip category={name} />
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError id="tx-category-error" errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </div>
            <Controller
              name="description"
              control={form.control}
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="tx-description">
                    Описание
                    <span>{field.value.length > 400 ? field.value.length + ' / 500' : 'необязательно'}</span>
                  </FieldLabel>
                  <Textarea
                    {...field}
                    id="tx-description"
                    placeholder={type === 'expense' ? 'Продукты на неделю' : 'Оплата проекта'}
                    rows={2}
                    maxLength={500}
                  />
                </Field>
              )}
            />
          </FieldGroup>

          <DialogFooter>
            {failure.message}
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={save.isPending}
            >
              Отмена
            </Button>
            <SubmitButton busy={save.isPending} disabled={preview}>
              {save.isPending && <Spinner aria-hidden="true" />}
              {preview ? 'Только просмотр' : transaction ? 'Сохранить' : 'Добавить'}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
