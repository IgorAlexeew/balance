import type { ComponentProps } from 'react'
import { inks, type Ink, type usePaperColor } from './use-paper-color'
import { useViewer } from '@/entities/session'
import { useLogout } from '@/features/auth'
import { Portrait } from '@/shared/ui/avatar'
import { BrushLabel } from '@/shared/ui/paper-surface'
import { Check, LogOut } from '@/shared/ui/pen-icons'
import { Popover, PopoverTrigger, PopoverContent } from '@/shared/ui/popover'

function PaletteSample() {
  return (
    <svg
      viewBox="0 0 82 62"
      className="sample-leaves"
      aria-hidden="true"
      stroke="#45718a"
      strokeWidth="1.25"
      strokeLinejoin="round"
    >
      <path fill="white" d="m5 14 6-10 26-1 7 9 19-1q6 0 6 5l1 18q0 4-5 4l-55 2q-5 0-5-5Z" />
      <path fill="var(--done-tab)" stroke="none" d="m6 15 6-10 24-1 8 10-10 1Z" />
      <path
        d="m12 24 3 3 7-8m5 5 21-1"
        fill="none"
        stroke="#237552"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path fill="white" d="m14 36 6-9 28-.5 7 9 16-.5q6 0 6 6l-.6 13q0 5-5 5l-53-1q-5 0-5-5Z" />
      <path fill="var(--next-tab)" stroke="none" d="m15 37 6-9 26-.5 8 10-31 1Z" />
      <path
        d="m23 44-.2 6 5-3-5-3Zm11 3h31"
        fill="none"
        stroke="#064977"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function ProfileButton(props: ComponentProps<'button'>) {
  const { data: user } = useViewer()
  return (
    <button
      type="button"
      className="profile-button"
      aria-label="Меню пользователя"
      title={user?.name ?? 'Профиль'}
      {...props}
    >
      <Portrait name={user?.name} image={user?.image} />
    </button>
  )
}

export function ProfileMenu(paper: ReturnType<typeof usePaperColor>) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <ProfileButton />
      </PopoverTrigger>
      <PopoverContent align="end" className="profile-menu" aria-label="Профиль">
        <div className="popover-scroll">
          <Profile {...paper} />
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function Profile({ ink, select }: ReturnType<typeof usePaperColor>) {
  const { data: user } = useViewer()
  const logout = useLogout()
  return (
    <>
      <div className="profile-owner">
        <Portrait name={user?.name} image={user?.image} />
        <div>
          <h2>{user?.name ?? 'Пользователь'}</h2>
          {user?.email && <p>{user.email}</p>}
        </div>
      </div>
      <fieldset className="palette-choices">
        <legend>Палитра вкладок подзадач</legend>
        <div>
          {(Object.keys(inks) as Ink[]).map((value) => (
            <label key={value} data-ink={value}>
              <input
                type="radio"
                name="step-paper"
                value={value}
                checked={value === ink}
                onChange={() => select(value)}
                className="sr-only"
              />
              <PaletteSample />
              <span>
                {ink === value && <Check />}
                {inks[value]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <button
        type="button"
        className="leave-profile"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        <LogOut />
        <BrushLabel>{logout.isPending ? 'Выходим…' : 'Выйти'}</BrushLabel>
      </button>
    </>
  )
}
