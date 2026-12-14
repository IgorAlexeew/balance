import { useLayoutEffect, useRef } from 'react'
import { toast } from 'sonner'
import type { FamilyGroupDTO } from '@balance/contracts'
import { InviteCode, MemberRow, useFamilyGroups, useActiveGroupStore } from '@/entities/family-group'
import { useViewer } from '@/entities/session'
import { CreateGroupDialog } from '@/features/family-create'
import { JoinGroupDialog } from '@/features/family-join'
import { GroupActions, RegenerateInviteCodeButton } from '@/features/family-membership'
import { fmtDate, plural } from '@/shared/lib/format'
import { animateUnlessReduced } from '@/shared/lib/motion'
import { Button } from '@/shared/ui/button'
import { Characters, PageHeading } from '@/shared/ui/notebook'
import { ArrowRight, RefreshCw } from '@/shared/ui/pen-icons'
import { Skeleton } from '@/shared/ui/skeleton'

function FamilyChoice({ group }: { group: FamilyGroupDTO }) {
  const { activeGroupId, setActiveGroupId } = useActiveGroupStore()
  const active = group.id === activeGroupId
  const label = useRef<HTMLSpanElement>(null)
  const restoreFocus = useRef(false)
  useLayoutEffect(() => {
    if (active && restoreFocus.current) label.current?.focus({ preventScroll: true })
    restoreFocus.current = false
  }, [active])
  return (
    <div className="family-choice" data-active={active || undefined}>
      <Button
        variant="secondary"
        inert={active}
        aria-hidden={active || undefined}
        onClick={(event) => {
          restoreFocus.current = event.detail === 0
          setActiveGroupId(group.id)
          toast.success(`Переключено на «${group.name}»`)
        }}
      >
        Сделать активной
        <ArrowRight />
      </Button>
      <span
        ref={label}
        tabIndex={-1}
        inert={!active}
        aria-hidden={!active || undefined}
        className="current-family"
      >
        <svg
          viewBox="0 0 40 38"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path pathLength="1" d="M27 5C13-2-2 12 5 26c6 15 34 9 30-10" strokeWidth="2.5" />
          <path pathLength="1" d="M12 17q4 3 7 8Q28 12 37 6" strokeWidth="4" />
        </svg>
        Активная группа
      </span>
    </div>
  )
}

function Family({ group, viewerId }: { group: FamilyGroupDTO; viewerId: string | null }) {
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
        <FamilyChoice group={group} />
        <GroupActions group={group} isOwner={isOwner} />
      </footer>
    </article>
  )
}

function writeFamily(article: Element) {
  const edges = article.querySelectorAll(
    '.family-invite > .paper-surface .paper-face, .family-code > .paper-surface .paper-face',
  )
  edges.forEach((edge, i) =>
    animateUnlessReduced(
      edge,
      {
        strokeDasharray: ['1.04 2', '1.04 2'],
        strokeDashoffset: [1.05, 0],
      },
      { duration: 265, delay: i * 32, fill: 'backwards', easing: 'cubic-bezier(.17,.61,.26,1)' },
    ),
  )
  article.querySelectorAll('.family-member:nth-child(-n+4) .portrait path:first-child').forEach((loop, i) => {
    animateUnlessReduced(
      loop,
      { strokeDasharray: ['180 210', '180 210'], strokeDashoffset: [184, 0] },
      {
        duration: 210,
        delay: i * 25,
        fill: 'backwards',
        easing: 'cubic-bezier(.18,.55,.21,1)',
      },
    )
  })
}

export function FamilyPage() {
  const { data: viewer } = useViewer()
  const { data: groups, isLoading, isError, refetch, isFetching } = useFamilyGroups()
  const empty = groups?.length === 0 && !isError
  const book = useRef<HTMLDivElement>(null)
  const previous = useRef<Set<Element> | null>(null)
  useLayoutEffect(() => {
    if (!groups) return
    const articles = new Set(book.current!.querySelectorAll('.family-entry'))
    const last = previous.current
    previous.current = articles
    if (!last) return
    for (const article of articles) if (!last.has(article)) writeFamily(article)
  }, [groups])

  return (
    <div className="family-book" ref={book}>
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
