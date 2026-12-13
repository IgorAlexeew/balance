import type { SVGProps } from 'react'

export type PenIcon = (props: SVGProps<SVGSVGElement>) => React.JSX.Element

// The first seven paths and the hand-cut cross are shared with the notebook demo.
function pen(name: string, path: string, weight = 2.35): PenIcon {
  return function Drawing({ className = '', ...props }) {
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
        <path d={path} />
      </svg>
    )
  }
}
export const Plus = pen('plus', 'M12 4.6 11.8 20M4.5 12.5l15.1-.4', 3)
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
export const ChevronRight = pen('right', 'M9 5q2 2.8 6.8 7L9 19', 3)
export const ChevronDown = pen('down', 'M5 9q3.5 3.1 7 6.8L19.5 9', 2.8)
export const ChevronLeft = pen('left', 'M15 5Q12.4 7.3 8 12l7.2 6.8', 3)
export const ChevronUpIcon = pen('up', 'M5 15 12 8.5 19 15', 2.8)
export const CircleIcon = pen('dot', 'M12 3C24 2 24 22 12 21S0 4 12 3Z')
export const Bell = pen(
  'bell',
  'M3 17q2.9-2.4 3-8C6.5 1.5 18 2 18.3 9Q18.4 14 21 16.4 15 18.1 3 17ZM10 20.7q2 2 4-.2M11.5 2v1.5M9 9.5q.1-1.7 1.6-2.3',
  2.15,
)
export const CalendarDays = pen(
  'calendar',
  'M6 4.8Q10 4 17 4.3q4-.1 4.2 3.6l.1 9.3Q21 21 17 21.3L6 21q-3 .2-3-3.1L2.6 9Q2 5 6 4.8ZM7.6 2l.2 5m8-5-.2 5M3 10q8-.5 18-.2M8 14h.1m3.7 0h.1m4.1 0h.2M8.2 18h.1m3.9 0h.1',
  2,
)
export const User = pen('user', 'M12 3c5.8-.5 6 8.5.1 8.7C6.3 12 6 3.3 12 3ZM4 21q.5-7 8-7t8 6.4', 2.5)
export const Users = pen(
  'users',
  'M8.6 4c5.5-.4 5 7.2-.1 7.5S3.6 4 8.6 4Zm6.3 1c5.5-.7 6 6.8.2 6.4M2 20q0-6 6.7-6 6.6.1 6.3 6m.4-5.9Q21 14 22 19',
  2.3,
)
export const Wallet = pen(
  'wallet',
  'M20.5 10 20 7.3q-8 .4-14 0-4-.4-2.3-2L17 2.6l.7 4.5M3 6.7l.5 10Q3 21 7 21l13-.5.4-4M22 11l-5 .3c-3.3.2-3.9 5-.4 5.1H22Z',
  2.15,
)
export const Sun = pen(
  'sun',
  'M12 6.5c7-.2 7.5 10.8.4 11s-8.6-10.1-.4-11ZM12 1.6 12.2 4m7.4.5-1.9 2m4.6 5.6-2.5-.1m-.5 7.4L17.5 18M12 22.4l.2-2.4m-7.5-.6L6.2 18M2 12h2M4.2 4.6 6.3 6.7',
  2.5,
)
export const ListTodo = pen(
  'list',
  'm2.8 6.4 2.5 2.4L9.1 4m3.7 3.1 8.4-.4M3 16l2.2 2.5 4-5.3m3.8 3.3q4.8.1 8.2-.2',
  2.7,
)
export const Trash2 = pen(
  'trash',
  'M3 6.5q8-.7 18-.2M6 7l.8 12q0 2 2.8 2l6-.2q2.3-.1 2.3-2.5L19 7M9 5l.3-2.3h5.1L15 5M10 10l.4 7M14.4 10l-.2 7',
  2.1,
)
export const LogOut = pen('exit', 'M11 3 4 3.4l-.6 17 8 .1M9 12l12-.5m-4.9-5L21 11.5l-4.7 5.1')
export const RotateCcw = pen(
  'again',
  'M4 10Q6 1.5 14 3.2c10 2 9 17.1-1.5 17.5q-5.6.2-8-5M3.3 4l.4 6 5.7-.5',
  2.6,
)
export const Sparkles = pen(
  'shine',
  'M10 4q.8 7 7 9-6.8 1.6-7.2 8-1-6-7.6-8Q8.7 11 10 4Zm8-2-.2 6M15 5h6M19 17l-.3 4m-2-1.9 4.3-.3',
)
export const Crown = pen('crown', 'M5 18 2.5 6 9 11 12 3l4 8 5-6-1.8 13Q12 17.6 5 18Zm1 3 12-.2')
export const Copy = pen('copy', 'M4 16 3 3l12-.5M8 7.3Q14 7 20.6 7L21 21H8Z')
export const TrendingUp = pen('income', 'M2 18 9 11l4 3L21 5m-7 0 7-.2.5 7', 2.6)
export const TrendingDown = pen('expense', 'M2 6l7 7 4-3 8 9m-7 0 7 .3.5-7', 2.6)
export const CheckCircle2 = pen('complete', 'M20 11c2 14-18 13-17 1Q4 1 15 4M8 11l4 4 9-11')
export const CheckCheck = pen('read', 'm2 12 5 5 9-11m-5 9 3 2 8-10')
export const UserPlus = pen(
  'join',
  'M8 3c6-.2 5.4 8 0 8.3-5-.1-5.4-8 0-8.3ZM2 20c0-7.3 12-8.4 12 .2m4-13-.2 8m-4-4 8-.5',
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
