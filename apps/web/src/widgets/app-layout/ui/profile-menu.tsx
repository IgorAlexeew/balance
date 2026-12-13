import { type ComponentProps, useId, useLayoutEffect, useRef } from 'react'
import { bindBrush, brushDashes } from '@/shared/lib/brush'
import { CoverPicker } from './cover-picker'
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

function PortraitRing() {
  const id = useId()
  const nib = useRef<SVGPathElement>(null)
  useLayoutEffect(() => {
    const path = nib.current!
    return bindBrush(path, (segments) => path.setAttribute('stroke-dasharray', brushDashes(segments)))
  }, [])

  return (
    <svg className="portrait-ring" viewBox="0 0 60 60" aria-hidden="true" focusable="false">
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="60" height="60">
        <path
          ref={nib}
          d="M17 7C31-1 48 4 54 18C62 36 49 56 31 56C15 57 4 46 4 30C4 16 15 3 33 4"
          fill="none"
          stroke="white"
          strokeWidth="9"
          strokeDasharray="0 2"
          pathLength="1"
        />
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
      <PortraitRing />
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
      <CoverPicker />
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
