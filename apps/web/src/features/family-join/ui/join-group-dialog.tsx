import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { familyJoinSchema, INVITE_CODE_LENGTH } from '@balance/contracts'
import { InviteLetter, familyApi, familyKeys, useActiveGroupStore } from '@/entities/family-group'
import { Button, SubmitButton } from '@/shared/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { UserPlus } from '@/shared/ui/pen-icons'
import { Spinner } from '@/shared/ui/spinner'

export function JoinGroupDialog() {
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()
  const setActiveGroupId = useActiveGroupStore((s) => s.setActiveGroupId)
  const [code, setCode] = useState('')
  const [showError, setShowError] = useState(false)
  const join = useMutation({
    mutationFn: familyApi.join,
    onSuccess: (group) => {
      setOpen(false)
      setActiveGroupId(group.id)
      toast.success(
        <>
          Вы вступили в группу <span className="receipt-subject">«{group.name}»</span>
        </>,
      )
      void queryClient.invalidateQueries({ queryKey: familyKeys.all })
    },
  })
  const valid = familyJoinSchema.safeParse({ inviteCode: code }).success
  const error =
    showError && !valid
      ? `В коде от 6 до ${INVITE_CODE_LENGTH} знаков. Подойдут латинские буквы, кроме I и O, и цифры от 2 до 9.`
      : join.error?.message

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          join.reset()
          setCode('')
          setShowError(false)
        }
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" disabled={join.isPending} aria-label="Вступить по коду">
          <UserPlus />
          <span>
            Вступить<span> по коду</span>
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="family-reply sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Вступить в группу</DialogTitle>
          <DialogDescription>
            <InviteLetter copied={valid} />
            Попросите код у одного из участников группы.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            setShowError(true)
            if (valid && !join.isPending) join.mutate(code)
          }}
        >
          <FieldGroup>
            <Field data-invalid={!!error}>
              <FieldLabel htmlFor="invitation">Код приглашения</FieldLabel>
              <Input
                id="invitation"
                value={code}
                onChange={(e) => {
                  if (join.error) join.reset()
                  setCode(e.target.value.toUpperCase().replace(/[\s-]/g, ''))
                }}
                placeholder="ABCD2345"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-invalid={!!error}
                aria-describedby={error ? 'invitation-error' : undefined}
                required
                readOnly={join.isPending}
              />
              <FieldError id="invitation-error">{error}</FieldError>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                Отмена
              </Button>
            </DialogClose>
            <SubmitButton busy={join.isPending} disabled={!code}>
              {join.isPending ? <Spinner /> : <UserPlus />}
              Вступить
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
