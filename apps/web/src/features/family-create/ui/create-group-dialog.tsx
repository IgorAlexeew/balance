import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { familyCreateSchema, type FamilyCreateInput } from '@balance/contracts'
import { FamilyHouse, familyApi, familyKeys, useActiveGroupStore } from '@/entities/family-group'
import { Button, SubmitButton } from '@/shared/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  useDialogError,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Plus } from '@/shared/ui/pen-icons'
import { Spinner } from '@/shared/ui/spinner'
import { Textarea } from '@/shared/ui/textarea'

export function CreateGroupDialog() {
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()
  const setActiveGroupId = useActiveGroupStore((s) => s.setActiveGroupId)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FamilyCreateInput>({
    resolver: zodResolver(familyCreateSchema),
    defaultValues: { name: '', description: '' },
  })
  const failure = useDialogError()
  const create = useMutation({
    mutationFn: familyApi.create,
    onSuccess: (group) => {
      setOpen(false)
      setActiveGroupId(group.id)
      toast.success('Группа создана')
      void queryClient.invalidateQueries({ queryKey: familyKeys.all })
    },
    onError: failure.onError,
    onMutate: failure.onMutate,
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) reset()
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button disabled={create.isPending} aria-label="Создать группу">
          <Plus />
          <span>
            Создать<span> группу</span>
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="family-write sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Новая группа</DialogTitle>
          <DialogDescription>
            <FamilyHouse />
            После создания группы вы получите код для близких.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={handleSubmit((values) => {
            if (!create.isPending) create.mutate(values)
          })}
        >
          <FieldGroup>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="family-name">Название</FieldLabel>
              <Input
                {...register('name')}
                id="family-name"
                placeholder="Например, семья Ивановых"
                maxLength={60}
                required
                disabled={create.isPending}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'family-name-error' : undefined}
              />
              <FieldError id="family-name-error" errors={[errors.name]} />
            </Field>
            <Field data-invalid={!!errors.description}>
              <FieldLabel htmlFor="family-description">
                Описание <span className="font-normal text-muted-foreground">(необязательно)</span>
              </FieldLabel>
              <Textarea
                {...register('description')}
                id="family-description"
                placeholder="Совместные планы и покупки"
                rows={3}
                maxLength={300}
                disabled={create.isPending}
                aria-invalid={!!errors.description}
                aria-describedby={errors.description ? 'family-description-error' : undefined}
              />
              <FieldError id="family-description-error" errors={[errors.description]} />
            </Field>
          </FieldGroup>
          <DialogFooter>
            {failure.message}
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Отмена
              </Button>
            </DialogClose>
            <SubmitButton busy={create.isPending}>
              {create.isPending ? <Spinner /> : <Plus />}
              Создать
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
