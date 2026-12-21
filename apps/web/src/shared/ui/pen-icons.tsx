import { useId, type ReactNode, type SVGProps } from 'react'
import { PenTrace } from './pen-trace'

export type PenIcon = (props: SVGProps<SVGSVGElement>) => React.JSX.Element

// A wide moving stroke reaches both uneven edges of a filled silhouette.
function Cutout({ d, children }: { d: string; children: ReactNode }) {
  const id = useId()
  return (
    <>
      <clipPath id={id}>
        <path d={d} />
      </clipPath>
      <g clipPath={'url(#' + id + ')'}>
        <rect width="24" height="24" />
        {children}
      </g>
    </>
  )
}

// The first seven paths and the hand-cut cross are shared with the notebook demo.
function pen(name: string, path: string | React.JSX.Element, weight = 2.35): PenIcon {
  return function Drawing({ className = '', children, ...props }) {
    return (
      <svg
        viewBox="0 0 24 24"
        width="1em"
        height="1em"
        className={'pen-icon pen-' + name + ' ' + className}
        aria-hidden="true"
        focusable="false"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={weight}
        stroke={weight ? 'currentColor' : 'none'}
        fill={weight ? 'none' : 'currentColor'}
        {...props}
      >
        {typeof path === 'string' && !weight && children ? (
          <Cutout d={path}>{children}</Cutout>
        ) : (
          <>
            {typeof path === 'string' ? <path d={path} /> : path}
            {children}
          </>
        )}
      </svg>
    )
  }
}
const plusStrokes = ['M12 4.6 11.8 20', 'M4.5 12.5l15.1-.4']
export const Plus = pen('plus', plusStrokes.join(''), 3)
export function DrawnPlus() {
  return (
    <Plus>
      <PenTrace d={plusStrokes} color="var(--primary)" />
    </Plus>
  )
}

export const Check = pen('check', 'm3 12 6 6 12-13', 3.3)
export const Pencil = pen('pencil', 'm3 21 1.4-5.8L17.9 2.6l3.5 3.8L8 19.2 3 21Zm1.4-5.8L8 19.2m7.1-14L19 9')
export const Play = pen('play', 'M7 4.5q-2-1-2 1.4V18q0 2.4 2 1.4l11.7-6.3q1.8-1.1 0-2.2Z')
export const Pause = pen('pause', 'm8 4-.3 15m8.3-15 .3 15', 3.3)
export const Clock = pen('clock', 'M21 12a9 9 0 1 1-18 .2A9 9 0 0 1 21 12Zm-9-5.4v5.5l3.6 2.1')
export const ArrowRight = pen('arrow', 'm4 12 14.7.2m-5.8-6.1 6 6-6 6', 2.9)
export const X = pen(
  'cross',
  'M4.4 4.2c.5-.5 1.4-.5 2 .1l5.6 5.8 5.9-5.7c.6-.6 1.4-.6 2-.1.5.6.5 1.5-.1 2L14 12l5.7 5.9c.5.6.5 1.5-.1 2-.6.5-1.4.4-1.9-.2L12 13.9l-5.8 5.7c-.6.6-1.5.6-2 .1-.5-.6-.5-1.4.1-2l5.8-5.8-5.7-5.7c-.6-.6-.6-1.4 0-2Z',
  0,
)
export function DrawnCross() {
  return (
    <X>
      <PenTrace
        d={['M5.2 5.2Q12 12.2 18.9 18.9', 'M18.9 5.2Q12 11.6 5.15 18.9']}
        color="var(--raspberry)"
        width={5}
      />
    </X>
  )
}

export const ChevronRight = pen('right', 'M9 5q2 2.8 6.8 7L9 19', 3)
export const ChevronDown = pen('down', 'M5 9q3.5 3.1 7 6.8L19.5 9', 2.8)
export const ChevronLeft = pen('left', 'M15 5Q12.4 7.3 8 12l7.2 6.8', 3)
export const ChevronUpIcon = pen('up', 'M5 15 12 8.5 19 15', 2.8)
export const CircleIcon = pen('dot', 'M12 3C24 2 24 22 12 21S0 4 12 3Z')
// The colour sits just inside or slips past the ink, as on the cover.
// At menu size a fold takes two pencil marks. A scaled pattern becomes grey.
const sunDisk = 'M17.7 11.6c.4 8.3-11.4 8.5-11.8.9-.3-7.9 11.1-9 11.8-.9Z'
export const Sun = pen(
  'sun',
  <>
    <path fill="var(--lemon)" d={sunDisk} />
    <path
      className="icon-hatch"
      stroke="var(--ochre)"
      d="m9.1 15.4 1.7-3m.6 3.9q1-2.4 3.1-5.3m-.5 4.5q1.1-1.6 1.3-2.6"
    />
    <path
      strokeWidth="2.35"
      d="m11.6 1 .2 2.2m8.1.7-2 2.3M23 11l-2.8.6m.3 7.7-2.3-1.7m-5.3 2.9.4 2.3m-7.6-4.1-1.4 1.8m-1-8-2.4.2m4.6-7.1L3.8 3.9"
    />
    <PenTrace d={sunDisk} color="#df4c70" width={2.24} />
  </>,
  1.9,
)
const taskTick = 'm7.4 10.8 2.5 2.4 5-5.6'
export const ListTodo = pen(
  'list',
  <>
    <path d="M6 6.4 17.7 4.3l3.2.5 1.3 15.8-14.6 1.8Z" fill="var(--sky)" />
    <path fill="white" d="M3 4.6Q7 4 17.7 3.8q1.5 9.5.8 13.4l-3.1 2.6-11.1.6Q3.1 18 3 4.6Z" />
    <path strokeWidth="2.4" d="M7.1 1.9 7 6M13.2 1.5l.5 4" />
    <path stroke="var(--sea)" strokeWidth="1.55" d="m7.1 16.9 4.2-.3" />
    <path className="icon-hatch" d="m14.1 19.2 1-3.1 3.3-.3" />
    <path className="icon-detail" stroke="var(--leaf)" strokeWidth="2.75" d={taskTick} />
    <PenTrace d={taskTick} color="#d52c59" width={2.83} />
  </>,
  1.8,
)
const clasp = 'm22 11.1-6 .1c-4.9.3-4.3 6 .1 5.9l6-.7Z'
export const Wallet = pen(
  'wallet',
  <>
    <path d="M1.8 9Q1 5.8 4 5.5L17 4q2.2-.3 2.5 3.7L10 15Z" fill="currentColor" />
    <path fill="var(--mint)" d="M7.7 9.8 6.1 3.4 14.8 1l2.6 8.6" />
    <path className="icon-hatch" stroke="var(--leaf)" d="m8.6 6 .8-1.7m1.1 3.3 2.1-3.8m.3 3.9.9-1.8" />
    <path d="M2 7.8Q6 9.7 18.9 7Q21 7 21 9l.3 9.3q0 2.7-3.9 2.7l-11.6.1q-3 .2-3.4-2.5Z" fill="var(--sky)" />
    <path
      className="icon-hatch"
      stroke="var(--sea)"
      d="m4.7 14.6 1.4-2.8m-1 6q.9-2.3 2.7-5.2m0 5.5 1.4-2.8"
    />
    <path d={clasp} fill="var(--peach)" />
    <path d="M16.5 14.1h.1" strokeWidth="2.1" />
    <PenTrace d={clasp} color="#db315a" width={2.11} />
  </>,
  1.85,
)
const dayCircle = 'M15.2 12.7c4.2 2.2-.2 6.8-2.6 4.3-2-2.2.1-4.6 3.4-4.5'
export const CalendarDays = pen(
  'calendar',
  <>
    <path fill="var(--sky)" d="M16 5q3.5-.7 4.1 3.1L23 19.8l-11.6.5" />
    <path fill="#fff" d="M4.6 5q6.6-.7 13.8-.1.9 7.4-.4 15.8-7 1.1-16 .3Q2 12.6 4.6 5Z" />
    <path d="m5 8.6 12.2-.2" stroke="var(--sky)" strokeWidth="2.8" />
    <path d="m8.4 2-.3 4.4m6.3-4.9-.2 4.7" stroke="var(--berry)" strokeWidth="2.7" />
    <path strokeWidth="2.2" d="m6.3 13.5.2.1m3.3-.3.1.1m-4.5 4h.3m3.5-.2h.3" />
    <path className="icon-detail" stroke="var(--berry)" d={dayCircle} />
    <PenTrace d={dayCircle} color="#065f90" width={2.06} />
  </>,
  1.8,
)
const envelopeFold = 'M2.1 6.4Q7.9 12 11 13.8q1.2.7 2.5-.3 4.7-3.4 8.3-7.7'
export const Mail = pen(
  'mail',
  <>
    <path
      fill="var(--sky)"
      d="M1.9 6q.1-1.6 2.1-1.7L19.5 4q2.3 0 2.5 1.8l.3 11.6q0 2.1-2.2 2.2L4 20q-1.7 0-1.8-1.8Z"
    />
    <path className="icon-hatch" stroke="var(--sea)" d="m3.7 13.9 1.6-3.2m-.9 6 2.4-4.5m11.5 5.2 1.6-3.5" />
    <path d="m2.8 18.8 7.1-5.7m4.5-.1 7 5.4" />
    <path d={envelopeFold + 'Q22.3 3.9 19 4L4.1 4.3Q2 4.3 2.1 6.4Z'} fill="white" />
    <path
      d="M9.6 13.6c-.2-3.5 5-3.6 5.1-.6.2 3.6-4.8 3.8-5.1.6Z"
      fill="var(--peach)"
      stroke="var(--berry)"
      strokeWidth="1.45"
    />
    <PenTrace d={envelopeFold} color="#1682b1" width={2} />
  </>,
  1.8,
)
export const Paperclip = pen(
  'paperclip',
  'M20.2 12.7 12 20.5C6 26-1.3 18 4 12.7l9.4-9.2c4.3-4.1 9.8 1.6 5.8 5.6l-9.4 9.2c-2.2 2.2-5.2-.8-3.2-3l8.4-8.1',
  2,
)
export const Lock = pen(
  'lock',
  <>
    <path d="M6.5 11Q6.3 2.2 12 2.2q5.7-.1 5.5 8" />
    <path fill="var(--lemon)" d="M4.6 10q8.4-.7 14.8-.3 1.1 6.6.1 11-7.1 1-15.5.3-.5-5.5.6-11Z" />
    <path d="m12 14 .1 3" strokeWidth="2.7" />
  </>,
  2,
)
export const Users = pen(
  'users',
  <>
    <path
      d="M11 18.9q.4-3 3.3-4.5l.1-1C9.2 11.4 11 4 16.1 4.4c5.8-.3 6.5 7.5 2.4 8.7l-.1 1q3.5.8 4.4 4.8"
      fill="#fff"
    />
    <path
      d="M12.3 8q1.7-.3 2.9-2.2 2.7 2.7 5.9 2.7 .5-4.9-4.2-5.4C13.6-.2 10.6 3 12 5.7Z"
      fill="var(--peach)"
      strokeWidth="1.5"
    />
    <path d="M11.5 18.9q.9-3.7 3.4-4.5l2.8 1.1.7-1.1q3.9 2.1 4.2 4.7" fill="var(--peach)" />
    <path
      d="M1.3 20.1q.3-3.2 4.8-5.1l-.1-1C1.4 12.4 2.1 5 7.5 5.1c4.8.2 6.5 6.5 2 8.4v1.3q4.1 1.3 4.6 5.1"
      fill="#fff"
    />
    <path
      d="M2.5 10c-2.4-1.6-1-4.5.8-4.4C4.1 2.1 6.4 4 7 3.9c2.8-3.3 6.7.7 3.9 2.9L9 6.7Q7.8 9 5.5 8.4L5 10Z"
      fill="var(--sky)"
      strokeWidth="1.52"
    />
    <path d="M1.4 20.1Q2 16.5 6 15l2.5 1.7 1.2-1.9q4.3 1.1 4.5 5.1" fill="var(--sky)" />
    <path d="m7.4 11.6 .1.1m2.5-.7.1.1m4.7-.7.1.2m2.9-.3.1.1" strokeWidth="1.35" />
    <PenTrace d={['M2 20.5Q5.5 19.5 12 20', 'M12 20q4-1.6 10.1-.9']} color="#d63960" width={1.96} />
  </>,
  1.68,
)
export const User = pen(
  'user',
  <>
    <path fill="white" d="M9.8 15.8v-2C4 11.9 4.8 3 12.3 3.1c6-.1 8.5 8.4 1.8 10.6l.1 2" />
    <path
      fill="var(--sky)"
      d="M6.1 10.8Q2.7 9 5.9 5.3 5.6 2.6 9 3.7c1.7-4.6 8.6-2.3 7.1 1.6l-2.7.5q-.6 2.6-3.6 1.9Q9 11 6 10.8Z"
    />
    <path d="m11.9 9.2h.1m3-.5.1.1" strokeWidth="1.55" />
    <path d="M12.1 11.5q1 1.4 2.1-.3" strokeWidth="1.12" />
    <path fill="var(--sky)" d="M2.8 21.3q.7-4.8 6.9-6.3l3.3 2.3 1.6-2.5q4.7.9 6.9 6" />
    <path className="icon-hatch" stroke="var(--sea)" d="m7.2 20.9 1.6-3m1 3.5 1.3-2.5" />
    <PenTrace d="M3 21.3q9-.8 18-.5" color="#138abb" width={1.85} />
  </>,
  1.89,
)
export const Bell = pen(
  'bell',
  <>
    <path d="M9 17c0 6.6 7.1 6.2 6.5-.8" fill="var(--peach)" />
    <path strokeWidth="2.2" d="M10.6 4c-.5-3.6 2.4-3 2.1-.7" />
    <path
      d="M2.7 17.1Q6 14.6 6 9.6C6.5 1.9 17.1 1 17.9 9q.7 4.3 3.6 6.7 1.4 2.9-18.2 2.6Z"
      fill="var(--lemon)"
    />
    <path className="icon-hatch" stroke="var(--ochre)" d="m11.9 15.8 3.8-7m-.9 6.6 2-3.9" />
    <path stroke="#fff" d="M8.8 10q-.1-1.9 1.4-2.7" />
  </>,
  2,
)
export const UserPlus = pen(
  'join',
  <>
    <path
      fill="var(--profile-paper, white)"
      d="M6.5 15.6v-2C-.4 11.4 2.6 3 8.3 3.9c5.8-.1 6.6 7.4 1.8 9.3l.3 2"
    />
    <path
      fill="var(--sky)"
      d="M3.3 10.4Q.3 9 2.5 6.1 2.3 3.5 5.5 4c1.8-4.4 7.2-1.1 6.1 1.9l-2.3.4Q8 9.1 6 8.1l-.8 2.5Z"
    />
    <path d="m8 10.3.1.1m2.8-.9.1.2" strokeWidth="1.52" />
    <path fill="var(--sky)" d="M1.3 21.3q.7-5.2 5.2-6.2l2.7 2.2 1.2-2.3q4 .7 5.4 5.6" />
    <path stroke="var(--berry)" strokeWidth="2.67" d="M19.2 5.6q-.6 4.3.3 8.4m-4.6-3.5 8-.8" />
  </>,
  1.75,
)
export const Trash2 = pen(
  'trash',
  <>
    <path d="M5.2 7.6q6.7-.6 13.5-1.9l-.2 12.9q-.3 2.1-2.7 2.2l-6.6.5q-1.9.1-2.3-2.2Z" />
    <path
      className="icon-hatch"
      d="m8.6 14.6 2.5-4.9M9 18.2q1.8-3.9 4.7-8.5m-2.1 9.1 4.8-8.6m-2.2 8.3 2.4-4.1"
    />
    <path d="m8 5.3.1-2 5.9-1 .9 2.7" />
    <path strokeWidth="2.8" d="M2.6 6.9q9-.7 18.6-2" />
  </>,
  2.05,
)
export const LogOut = pen(
  'exit',
  <>
    <path d="m4 5 9.6-.8.6 16.5-10.4-.2" />
    <path fill="#ffe0e8" d="M3.1 4.7 9 2q.7 7.4.5 20.2l-6-2Z" />
    <path strokeWidth="1.5" d="m6.7 11.5.2.2" />
    <path stroke="#fff" strokeWidth="5.6" d="M12.1 12h5" />
    <path strokeWidth="2.5" d="M12 12.6q4.7-.6 10-.4m-4.4-4.4L22 12l-4.2 4.4" />
  </>,
  1.95,
)
export const RotateCcw = pen(
  'again',
  <>
    <path d="M3.7 10.1C5.4 1.2 17.1.3 20.6 8.4 24.9 21.5 8 24.2 4.7 15.9" />
    <path fill="currentColor" d="m2.3 4.1 1.6 6.4q2.7-.7 6.8-2.4L4.9 8Z" strokeWidth="1.83" />
    <path className="icon-hatch" d="M16.5 6.2q2.1 1.7 2.3 4.1" />
  </>,
  2.37,
)
export const Sparkles = pen(
  'shine',
  <>
    <path fill="var(--lemon)" d="M10.6 3.2q.7 8.6 7.2 9.7-7.5 1.4-8.7 9.1-.7-6.5-7.6-9.9Q9.2 11 10.6 3.2Z" />
    <path className="icon-hatch" d="m8.3 14.1 1.4-2.7m-.5 4.4 1.9-3.6" />
    <path d="M18 1.8v6m-3.1-3 6.2.2m-1 11.7L20 21m-2.3-2.3 4.5.1" strokeWidth="2.2" />
  </>,
  2.08,
)
export const Crown = pen(
  'crown',
  <>
    <path fill="var(--lemon)" d="M5.1 17.6 2 6.7 9 11l2.9-8.1 4.6 7.5 5.3-5.3-1.4 11.8q-8.4-.5-15.3.7Z" />
    <path className="icon-hatch" stroke="var(--ochre)" d="m12 14.7 1.9-3.8m.9 4.1 1.1-2.5m1.3 2.4L19 11" />
    <path strokeWidth="2.4" d="m6 21 13.4-.9" />
  </>,
  2.1,
)
export const Copy = pen(
  'copy',
  <>
    <path
      className="copy-back"
      pathLength="1"
      d="m5.4 16.9-2.5.3Q1.5 9.7 2 3.6l12.2-1.8.6 3.4"
      fill="var(--sky)"
    />
    <path
      className="copy-front"
      pathLength="1"
      fill="white"
      d="M7.5 6.8q5.8.3 10.3-.2l4.3 4.3Q22 17 21 22q-5.6.1-13.6-.4Z"
    />
    <path
      className="copy-front"
      pathLength="1"
      d="m17.2 7.5-.4 4.7 4.9-.8"
      strokeWidth="1.65"
      fill="var(--mint)"
    />
    <path
      className="icon-hatch copy-front"
      pathLength="1"
      stroke="var(--sea)"
      d="m10.5 15.1 7-.6m-6.8 3.7 4.9-.5"
    />
  </>,
  1.96,
)
export const TrendingUp = pen(
  'income',
  <>
    <path d="M2.2 18.9q2.1-2.3 6.3-8l5 3.6L21.3 4m-7 .5q3.2-.6 7.1-.4l.2 7.2" />
    <path className="icon-hatch" d="m8.7 14.7-1.8 3.7m4-2.3-1 2.1m3.3-.5-.6 1.4" />
  </>,
  2.44,
)
export const TrendingDown = pen(
  'expense',
  <>
    <path d="M2.2 5.9q3.6 3.1 6.6 7.6l4.9-3.6 7.7 9.5m-6.9-.3 6.7.5.2-7.3" />
    <path className="icon-hatch" d="m10.4 6.1-1.5 3.2m4.5-4.7-2 3.6m4.6-4-1.4 2.6" />
  </>,
  2.44,
)
export const CheckCircle2 = pen(
  'complete',
  <>
    <path d="M20.5 11.5C22.1 25.8-.5 23 3.1 9.3 5.1 2.2 11.5 2.5 15 3.4" />
    <path strokeWidth="2.9" d="m7.5 11.7 4.1 3.6Q16 9 21.3 4" />
  </>,
)
export const CheckCheck = pen(
  'read',
  <>
    <path strokeWidth="2.45" d="m1.6 13 4.8 4.5 8-11.2" />
    <path className="icon-hatch" d="M7 11.8Q9.1 9 12 5.7" />
    <path strokeWidth="2.95" d="M10.9 15.4 14 18Q17 12.6 22.2 7.1" />
  </>,
)
export {
  Clock as Clock3,
  Clock as AlarmClock,
  CalendarDays as CalendarIcon,
  X as XIcon,
  Check as CheckIcon,
  User as UserRound,
  ChevronRight as ChevronRightIcon,
  ChevronDown as ChevronDownIcon,
  ChevronLeft as ChevronLeftIcon,
  Bell as BellRing,
  RotateCcw as RefreshCw,
}

export const ArrowLeft = pen(
  'arrow',
  'M11.2 3.1c1-.6 1.9.4 1.3 1.3-2 2.6-3.8 4.6-6.1 6.4 4.7-.4 8.9-.3 13.8 0 1.3.1 1.9.7 1.6 1.7-.2 1.1-.9 1.5-2.1 1.3-4.7-.5-8.6-.5-13.1-.2 1.8 1.5 3.6 3.1 5.5 4.5 1 .8.9 2.1-.1 2.6-.7.5-1.3.1-1.8-.4-2.9-2.3-5.3-4.7-7.6-6.5-.9-.6-.9-1.8-.2-2.5 3.3-2.4 6-5.9 8.8-8.2Z',
  0,
)
export const Menu = pen(
  'dots',
  'M3.7 4.3c5.5-.7 11.2-.2 16.6.1 1.2.1 1.8.8 1.4 1.8-.2.9-1 1.4-2 1.2-4.8-.4-10.9-.6-15.8.1-1.1.2-1.9-.4-2-1.3-.2-1.1.6-1.8 1.8-1.9Zm.4 6.3c3.8-.1 7.1.3 10.9.6 1.2.1 1.8.8 1.6 1.8-.1 1-1 1.4-2 1.3-3.7-.4-6.9-.5-10.6-.3-1.3.1-2-.6-2-1.6 0-1 .8-1.7 2.1-1.8ZM4 17.4c5.5-.5 11-.5 16.2-.2 1.3 0 1.9.7 1.7 1.7-.1 1-.9 1.7-2.1 1.5-4.8-.5-10.6-.2-15.6.4-1.2.1-2-.5-2.1-1.5-.1-1 .6-1.7 1.9-1.9Z',
  0,
)
