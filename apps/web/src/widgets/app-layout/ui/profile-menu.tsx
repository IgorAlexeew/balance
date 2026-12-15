import { type ComponentProps, useId } from 'react'
import { PenTrace } from '@/shared/ui/pen-trace'
import { CoverPicker } from './cover-picker'
import { inks, type Ink, type usePaperColor } from './use-paper-color'
import { useViewer } from '@/entities/session'
import { useLogout } from '@/features/auth'
import { Portrait } from '@/shared/ui/avatar'
import { BrushLabel } from '@/shared/ui/paper-surface'
import { Check, ChevronRight, LogOut } from '@/shared/ui/pen-icons'
import { Popover, PopoverTrigger, PopoverContent } from '@/shared/ui/popover'

function PaletteSample() {
  return (
    <svg
      viewBox="0 0 94 52"
      className="sample-leaves"
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path fill="var(--done-tab)" d="M4 13Q7 6 18 7L61 1 57 4 65 3 62 8 66 8 61 14 9 23 11 20 3 20Z" />
      <path fill="var(--next-tab)" d="M11 25Q63 10 84 13L80 15 85 16 81 20 83 21 78 27 9 37 13 34 8 35Z" />
      <path
        fill="var(--expired-tab)"
        d="M21 39L86 29 82 32 91 31 85 38 87 39 83 42Q56 43 15 50L19 46 14 46Z"
      />
      <g fill="none" stroke="var(--running-tab)" strokeWidth="1.75">
        <path d="M9 10Q32 5 54 3m-45 18 7-1M11 27l62-12m5 4-5 5M18 45l5-6 55-8" />
        <path d="m25 15 4-6m1 6 6-7m0 6 3-4m-18 20 4-6m1 6 6-8m33 18 6-8m0 8 6-9m-1 9 4-6" />
        <path className="sample-pencil" d="m41 13 4-6m2 5 4-5M31 29l4-7m2 6 5-7m12 20 6-8m0 7 4-6" />
      </g>
    </svg>
  )
}

function PortraitRing() {
  const id = useId()
  return (
    <svg className="portrait-ring" viewBox="0 0 60 60" aria-hidden="true" focusable="false">
      <mask id={id} strokeWidth="9" maskUnits="userSpaceOnUse" x="0" y="0" width="60" height="60">
        <PenTrace d="M17 7C31-1 48 4 54 18C62 36 49 56 31 56C15 57 4 46 4 30C4 16 15 3 33 4" color="white" />
      </mask>
      <g mask={'url(#' + id + ')'} fill="currentColor">
        <path d="M16 7Q28-.3 40 4C51 8 57 18 57 29C57 45 45 57 31 57C14 58 2.7 46 2.9 30Q3 14 16.4 7.3Q24 3 34.5 4.7Q15 4.5 8.3 18C.6 32 7 54.8 30.1 54.6C44 55 55.8 43.1 55 28C54.4 14 45 4.8 30.5 4.3Q25.3 4 16 7Z" />
        <path
          opacity=".74"
          d="M32.5 2.5Q51 2 56.4 20Q49 3.8 32.5 2.5ZM2.2 35Q6.3 52 22 56.7Q5 53 2.2 35ZM11.5 9.6Q17.5 3.2 27.1 3.1Q17 5 11.5 9.6Z"
        />
      </g>
    </svg>
  )
}

export function ProfileButton({ named, ...props }: ComponentProps<'button'> & { named?: boolean }) {
  const { data: user } = useViewer()
  const portrait = (
    <>
      <Portrait name={user?.name} image={user?.image} />
      <PortraitRing />
    </>
  )
  return (
    <button
      type="button"
      className="profile-button"
      aria-label={named ? undefined : 'Меню пользователя'}
      title={user?.name ?? 'Профиль'}
      {...props}
    >
      {named ? (
        <>
          <span className="owner-stamp">{portrait}</span>
          <span className="profile-caption">
            <strong>{user?.name ?? 'Пользователь'}</strong>
            <BrushLabel>Профиль и обложка</BrushLabel>
          </span>
          <ChevronRight />
        </>
      ) : (
        portrait
      )}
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
      <CoverPicker />
      <fieldset className="palette-choices">
        <legend>Цвета подзадач</legend>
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
                <Check />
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
