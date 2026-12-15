export function Stopwatch() {
  return (
    <span className="watch-label" aria-hidden="true">
      <svg
        viewBox="0 0 64 58"
        fill="none"
        stroke="#154969"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path stroke="#ec5275" d="M12 18 5 14m6 11-8-1m12-11-3-7" />
        <path d="m22 13-3-5-5 5 5 5m26-3 5-6 6 6-7 6" fill="#fc8ba4" />
        <path d="M30 6v7m9-7v7M27 3h15v5H27Z" fill="#ffda76" />
        <path d="M35 10C7 8 4 54 34 55c29 1 31-44 1-45Z" fill="#68cbf2" />
        <path d="M35 15C13 14 12 49 34 50c23 1 25-35 1-35Z" fill="white" strokeWidth="2" />
        <path stroke="#3b8fba" strokeWidth="1.8" d="M35 19v3m-14 11h3m12 13v-3m12-11h-3" />
        <path
          stroke="#f55c80"
          strokeWidth="3.1"
          pathLength="1"
          className="watch-hand"
          d="M27 28l8 6q3-6 8-11"
        />
        <path stroke="#317eab" strokeWidth="1.45" d="m44 51 3-4m-8 6 2-3m-6 3 2-2" />
      </svg>
      Таймер
    </span>
  )
}

/** A scale in ink. One mark per displayed second, driven by the same
 * server deadline as the digits. Keep the wash and the orb motionless. */
export function TimeScale({ left, minutes }: { left: number; minutes: number }) {
  const elapsed = Math.min(1, Math.max(0, 1 - left / (minutes * 60)))
  const curve = 'M6 13Q47 11 97 13T183 12Q204 11 233 12'
  return (
    <svg className="time-scale" viewBox="0 0 240 26" aria-hidden="true" fill="none" strokeLinecap="round">
      <path d={curve} stroke="#ffffff" strokeWidth="6.8" />
      <path
        d={curve}
        className="time-left"
        stroke="currentColor"
        strokeWidth="5.75"
        pathLength="1"
        strokeDasharray="1 1.12"
        strokeDashoffset={elapsed}
      />
      <path stroke="#155b80" strokeWidth="1.85" d="M6 5v15m56-15 1 6m56-5 1 5m56-6-.6 6m57-6-.8 14" />
      <path
        stroke="#4182a1"
        strokeWidth="1.45"
        d="M20 6v2m14-3 .2 3M48 5v2m28-1v2m15-2-.5 3m14-2v2m28-2v3m14-3v2m14-3v3m29-4v3m14-3-.4 2m15-2v2"
      />
      <g className="time-tip" style={{ transform: 'translateX(' + (6 + 227 * (1 - elapsed)) + 'px)' }}>
        <path
          d="M.6 6C8.6 7 9 19 .8 20C-9.2 20-8.8 6 .6 6Z"
          fill="#fffdf7"
          stroke="currentColor"
          strokeWidth="2.4"
        />
        <path stroke="#f36380" strokeWidth="4.3" d="M0 13h.25" />
      </g>
    </svg>
  )
}
