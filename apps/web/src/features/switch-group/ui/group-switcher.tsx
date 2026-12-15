import { captureMotion } from '@/shared/lib/motion'
import { useState, type ComponentProps } from 'react'
import { ChevronDown, ChevronRight, Plus, User, Users, Check, RotateCcw } from '@/shared/ui/pen-icons'
import { useNavigate } from 'react-router'
import { useActiveGroup } from '@/entities/family-group'
import { routes } from '@/shared/config'
import { InkText } from '@/shared/ui/ink-text'
import { PaperSurface } from '@/shared/ui/paper-surface'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'

/** The chosen family remains the current scope while the list of names is loading. */
export function GroupButton({ inMenu, ...props }: ComponentProps<'button'> & { inMenu?: boolean }) {
  const { group, groupId } = useActiveGroup()
  const name = groupId ? (group?.name ?? 'Семья') : 'Личное'
  const Icon = groupId ? Users : User
  return (
    <button type="button" className="scope-button" title={name} {...props}>
      <PaperSurface seed="scope" />
      <Icon />
      <InkText>{name}</InkText>
      {inMenu ? <ChevronRight /> : <ChevronDown />}
    </button>
  )
}

export function GroupOptions({ close }: { close: () => void }) {
  const navigate = useNavigate()
  const { groupId, groups, setActiveGroupId, isLoading, isError, refetch } = useActiveGroup()
  const choose = (id: string | null) => {
    setActiveGroupId(id)
    close()
  }
  return (
    <>
      <h2 className="scope-title">Личное и семья</h2>
      <div
        className="scope-list"
        onKeyDown={(event) => {
          if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
          const options = Array.from(
            event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
          )
          const index = options.indexOf(event.target as HTMLButtonElement)
          const offset = event.key === 'ArrowDown' ? 1 : -1
          const next =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? options.length - 1
                : (index + offset + options.length) % options.length
          options[next]?.focus()
          event.preventDefault()
        }}
      >
        <button type="button" onClick={() => choose(null)} aria-current={!groupId}>
          <PaperSurface seed="personal" />
          <User />
          Личное{!groupId && <Check />}
        </button>
        {isLoading && <p role="status">Загружаем семьи…</p>}
        {groups.map((g) => (
          <button type="button" key={g.id} onClick={() => choose(g.id)} aria-current={groupId === g.id}>
            <PaperSurface seed={g.id} />
            <Users />
            <span>{g.name}</span>
            {groupId === g.id ? (
              <Check />
            ) : (
              <small>
                <span className="sr-only">Участников </span>
                {g.members.length}
              </small>
            )}
          </button>
        ))}
        {isError && (
          <button type="button" onClick={() => void refetch()}>
            <PaperSurface seed="update-families" />
            <RotateCcw />
            Обновить список семей
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            close()
            void navigate(routes.family, { viewTransition: captureMotion.matches })
          }}
        >
          <PaperSurface seed="join-family" />
          <Plus />
          Создать группу или&nbsp;вступить по&nbsp;коду
        </button>
      </div>
    </>
  )
}

export function GroupSwitcher() {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <GroupButton />
      </PopoverTrigger>
      <PopoverContent align="end" className="scope-options" aria-label="Личное и семья">
        <div className="popover-scroll">
          <GroupOptions close={() => setOpen(false)} />
        </div>
      </PopoverContent>
    </Popover>
  )
}
