import { toast } from 'sonner'
import type { FamilyGroupDTO } from '@balance/contracts'
import { InviteCode, MemberRow, useFamilyGroups, useActiveGroupStore } from '@/entities/family-group'
import { useViewer } from '@/entities/session'
import { CreateGroupDialog } from '@/features/family-create'
import { JoinGroupDialog } from '@/features/family-join'
import { GroupActions, RegenerateInviteCodeButton } from '@/features/family-membership'
import { fmtDate, plural } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Characters, PageHeading } from '@/shared/ui/notebook'
import { ArrowRight, Check, RefreshCw } from '@/shared/ui/pen-icons'
import { Skeleton } from '@/shared/ui/skeleton'

function Family({ group, viewerId }: { group: FamilyGroupDTO; viewerId: string | null }) {
  const { activeGroupId, setActiveGroupId } = useActiveGroupStore()
  const isOwner = group.ownerId === viewerId
  const count = group.members.length
  const members = [...group.members].sort((a, b) =>
    a.role !== b.role ? (a.role === 'owner' ? -1 : 1) : (a.name ?? '').localeCompare(b.name ?? '', 'ru'),
  )

  return (
    <article aria-labelledby={'family-' + group.id} className="family-entry">
      <section className="family-list">
        <h2 id={'family-' + group.id}>{group.name}</h2>
        <p className="family-info">
          {count} {plural(count, 'участник', 'участника', 'участников')}
          <span aria-hidden="true">·</span>
          <time dateTime={group.createdAt}>создана {fmtDate(group.createdAt)}</time>
        </p>
        {group.description && <p className="family-about">{group.description}</p>}
        <ul aria-label="Участники">
          {members.map((member) => (
            <MemberRow key={member.id} member={member} isMe={member.userId === viewerId} />
          ))}
        </ul>
      </section>
      <InviteCode
        code={group.inviteCode}
        action={isOwner ? <RegenerateInviteCodeButton group={group} /> : null}
      />
      <footer>
        {group.id === activeGroupId ? (
          <span className="current-family">
            <Check />
            Активная группа
          </span>
        ) : (
          <Button
            variant="secondary"
            onClick={() => {
              setActiveGroupId(group.id)
              toast.success(`Переключено на «${group.name}»`)
            }}
          >
            Сделать активной
            <ArrowRight />
          </Button>
        )}
        <GroupActions group={group} isOwner={isOwner} />
      </footer>
    </article>
  )
}

export function FamilyPage() {
  const { data: viewer } = useViewer()
  const { data: groups, isLoading, isError, refetch, isFetching } = useFamilyGroups()
  const empty = groups?.length === 0 && !isError

  return (
    <div className="family-book">
      {empty && <Characters />}
      <PageHeading
        title="Семейные группы"
        scope={
          empty
            ? 'Пригласите близких по коду, чтобы вместе планировать дела, вести бюджет и делиться событиями.'
            : 'Общие задачи, бюджет и календарь'
        }
      >
        <CreateGroupDialog />
        <JoinGroupDialog />
      </PageHeading>

      {isLoading && (
        <div className="family-loading" role="status">
          <span className="sr-only">Загружаем семейные группы</span>
          <Skeleton className="h-10 w-1/2" />
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}
      {isError && (
        <div className="family-error" role="alert">
          <p>Не удалось загрузить семейные группы</p>
          <Button variant="outline" disabled={isFetching} onClick={() => void refetch()}>
            <RefreshCw />
            Повторить
          </Button>
        </div>
      )}
      {groups?.map((group) => (
        <Family key={group.id} group={group} viewerId={viewer?.id ?? null} />
      ))}
    </div>
  )
}
