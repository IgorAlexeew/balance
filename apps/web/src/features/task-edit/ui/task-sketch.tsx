/** A small checklist occupies the margin next to the title. The pencil
 * itself remains still while the tick and the note appear on the page. */
export function TaskSketch() {
  return (
    <svg
      className="task-sketch"
      viewBox="0 0 94 82"
      aria-hidden="true"
      fill="none"
      stroke="#194864"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 56Q2 36 34 31q52-15 54 3c4 11-2 22-18 27Q16 79 7 56Z" fill="#d2f0fc" stroke="none" />
      <path
        d="m23 72 5-7m0 9 6-10m-1 10 5-7m0 7 7-11m-2 10 5-8m0 7 7-10m-2 10 8-11m-3 10 7-10m-1 9 7-13m-2 12 5-9m0 6 3-6"
        stroke="#78b8cf"
        strokeWidth="1.45"
      />
      <path d="M16 19q-1-3 3-4l47-3 5 51q1 3-3 4l-45 3q-4 0-4-3Z" fill="#76c5e8" />
      <path d="M13 17q0-4 3-4L60 9q4-.4 4 3l4 48q.4 3-3 4l-44 3q-4 .2-4-3Z" fill="#fffdf8" />
      <path d="M23 18 21 9m11 8-.5-9M44 16 43 7m12 8L54 6" strokeWidth="3.3" />
      <path d="M24 25q15-2 29-2" stroke="#ed547d" strokeWidth="3.6" />
      <path d="m24 33 7-.6.7 7-7.3.8ZM25 47l7-.6.8 7-7.3.7Z" strokeWidth="1.8" />
      <path d="M39 36q11-1 16-1M40 49l7-.5" stroke="#76a5b8" />
      <path
        className="task-sketch-tick"
        pathLength="1"
        stroke="#15966f"
        strokeWidth="4"
        d="m23 35 4 4.5q6-10 10-13"
      />
      <path d="M49 51 77 10q3-5 8-2l3 2q4 3 0 9L59 58 45 64Z" fill="#fcb74a" />
      <path d="m49 51-4 13 14-6-4-1.6-.4-4.1Z" fill="#ffe5bf" />
      <path d="m45 64 6-2-4-3Z" fill="#124669" />
      <path d="M72 17 77 10q3-5 8-2l3 2q4 3 0 9l-5 6Z" fill="#fa7194" />
      <path d="m52 49 17-25m11-10 2-3" stroke="#fffbea" />
      <path d="M58 54 78 26" stroke="#e17533" strokeWidth="3.1" />
      <path d="m70 20 4-5 11 8-4 5Z" fill="#c6f0fa" />
      <path
        className="task-sketch-trace"
        pathLength="1"
        d="M26 61q8-4 12-.6l5 1"
        stroke="#498eaa"
        strokeWidth="1.65"
      />
    </svg>
  )
}
