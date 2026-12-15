import type { TaskFilter } from '@balance/contracts'
import { PenTrace } from '@/shared/ui/pen-trace'

const marks = {
  all: (
    <>
      <path d="M7 4 25 3l2 20-16 4Z" fill="#ffd7df" />
      <path d="M4.6 8 21 6.4q2 0 2.2 2L25 26Q25 28 23 28H5Q3 28 3 26L2.5 10Q2 8 4.6 8Z" fill="#fcfeff" />
      <path d="m8 14 10-1m-9.5 5.6 11-.6m-11 5 5-.3" stroke="#429fc8" />
      <path d="m17 26 3-4m0 4 2-2" strokeWidth="1.25" stroke="#559bbd" />
      <PenTrace d={['M8 14l10-1', 'M8.5 18.6l11-.6', 'M8.5 23l5-.3']} color="#095a88" />
    </>
  ),
  todo: (
    <>
      <path d="M7.5 20.5 21 4q1.5-1.6 3.4-.2l3.2 2.8q1.4 1.3.2 3.2L14 26l-10 3Z" fill="#ff91a4" />
      <path d="m8 20 6 6-10 3Z" fill="#fff8d8" />
      <path d="m18.7 7 6.6 5.3-2.5 3.3-6.7-5.3Z" fill="#b3ebff" />
      <path d="m6 25 2.6 2.5M13 18l3.6-4" stroke="white" strokeWidth="1.7" />
      <path d="m2 14 3 1M5 8l4 4m3-9v4" stroke="#df5478" />
      <PenTrace d={['M8.8 12 4 7', 'M5 15 1 14', 'M12 7V2']} color="#ba2851" />
    </>
  ),
  done: (
    <>
      <path d="M24.6 14 25 24q0 3-3 3.2l-15 .5q-3 .1-3.1-3L3 9Q3 6 6 6l12-.5" fill="#c6f4df" />
      <path d="M9 15.6l5 4.8Q20 11 28 4" strokeWidth="3.7" stroke="#228059" />
      <path d="m7 24 2-3m1 4 1-2m6 2 4-5m0 4 2-3" strokeWidth="1.2" stroke="#57ac8d" />
      <PenTrace d="M9 15.6l5 4.8Q20 11 28 4" color="#0d503e" width={3.7} />
    </>
  ),
  overdue: (
    <>
      <path fill="#fff" d="M7 5q0 8 7 11-7 6-7 11l18-.8q0-5.9-7.5-10.2Q25 12 24 5Z" />
      <path
        d="M13 11h6l-3.2 4Zm2.9 6v3m-6 5q6-7 12.5-.2Z"
        fill="#ff9e7b"
        stroke="#ed735b"
        strokeWidth="1.4"
      />
      <path d="M5 3h21v3L5 6.5ZM5 26l21-.4-.4 3H5Z" fill="#fc91aa" />
      <path d="M3 9 2 12m26 1 2-3" stroke="#ec5275" />
      <PenTrace d={['M13 10.4q5 3 3 9.6', 'M10 24q5-6 12 0']} color="#be3157" />
    </>
  ),
}

export function TaskMark({ status }: { status: TaskFilter }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className="task-mark"
      aria-hidden="true"
      fill="none"
      stroke="#164966"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {marks[status]}
    </svg>
  )
}
