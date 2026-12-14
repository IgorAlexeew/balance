import type { FamilyGroupDTO } from '@balance/contracts'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'
import { LogOut, RefreshCw, Trash2 } from '@/shared/ui/pen-icons'
import { Spinner } from '@/shared/ui/spinner'
import { useMembershipActions } from '../model/use-membership-actions'

export function GroupActions({ group, isOwner }: { group: FamilyGroupDTO; isOwner: boolean }) {
  const { leave, remove } = useMembershipActions()
  const busy = leave.isPending || remove.isPending
  const lastMember = group.members.length === 1

  return (
    <div className="family-actions">
      <ConfirmDialog
        trigger={
          <Button variant="ghost" size="sm" disabled={busy}>
            {leave.isPending ? <Spinner /> : <LogOut />}
            Выйти
          </Button>
        }
        title="Выйти из группы?"
        description={
          lastMember
            ? `В группе «${group.name}» остались только вы. Вместе с ней удалятся общие задачи, записи бюджета и события. Восстановить их не получится.`
            : `Вы потеряете доступ к общим задачам, бюджету и календарю группы «${group.name}».` +
              (isOwner ? ' Владельцем станет тот, кто вступил раньше остальных.' : '')
        }
        confirmLabel="Выйти"
        onConfirm={() => leave.mutate(group.id)}
      />
      {isOwner && (
        <ConfirmDialog
          trigger={
            <Button variant="ghost" size="sm" className="text-destructive" disabled={busy}>
              {remove.isPending ? <Spinner /> : <Trash2 />}
              Удалить
            </Button>
          }
          title="Удалить группу?"
          description={`Все участники группы «${group.name}» потеряют общие задачи, записи бюджета и события. Восстановить их не получится.`}
          onConfirm={() => remove.mutate(group.id)}
        />
      )}
    </div>
  )
}

export function RegenerateInviteCodeButton({ group }: { group: FamilyGroupDTO }) {
  const { regenerateCode } = useMembershipActions()
  return (
    <ConfirmDialog
      title="Обновить код приглашения?"
      description={`Старый код перестанет работать. Все участники останутся в группе «${group.name}».`}
      confirmLabel="Обновить"
      destructive={false}
      onConfirm={() => regenerateCode.mutate(group.id)}
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Обновить код приглашения"
          disabled={regenerateCode.isPending}
        >
          {regenerateCode.isPending ? <Spinner /> : <RefreshCw />}
          Обновить код
        </Button>
      }
    />
  )
}
