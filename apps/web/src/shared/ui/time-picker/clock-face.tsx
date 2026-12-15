import type { ClockValue } from './clock-value'

// A rotation matrix lets CSS interpolate the shorter arc across twelve o'clock.
function turn(fraction: number) {
  const angle = 2 * Math.PI * fraction
  const x = Math.cos(angle)
  const y = Math.sin(angle)
  return { transform: 'matrix(' + [x, y, -y, x, 0, 0].join(',') + ')' }
}

export function ClockFace({ hours, minutes }: ClockValue) {
  const minute = Number(minutes) / 60
  const hour = (Number(hours) + minute) / 12
  return (
    <svg
      className="clock-face"
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="#134966"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.6"
    >
      <path d="M10 89c13-6 28-2 42-4s34-1 40 2c1 5-23 6-37 5-22-1-37 5-45-3Z" fill="#c6ecfa" stroke="none" />
      <path d="m25 74-5 12q-1 6 5 2l9-10m39-5 6 12q1 6-5 2l-9-9" fill="#288ab4" />
      <path d="m22 22 6 7m48-9-6 8M49 13l.2 6" />
      <path d="M44 13q-4-7 0-7l10-.2q4 0 1 7Z" fill="#59bee9" />
      <path d="M11 32C0 18 24 0 33 12q-1 2-8 7T11 32Zm76-2c12-12-9-31-21-19q3 4 11 8t10 11Z" fill="#fa7898" />
      <path d="M12 21q3-6 11-8m52-3q6 0 10 7" stroke="white" strokeWidth="2" />
      <path d="M8 41 2 38m7-3-4-5m86 9 6-4m-6-2 3-6" stroke="#eb4f75" strokeWidth="3" />
      <path
        d="M45 15C24 17 12 33 13 54c2 22 20 34 40 33 23-1 36-19 34-40C85 25 68 13 45 15Z"
        fill="#67caef"
      />
      <path d="m55 84 7-7m1 5 10-10m-3 7 11-12m-5 8 7-8" stroke="#0f71a0" strokeWidth="1.5" />
      <path
        d="M51 20C34 19 18 32 19 51c1 16 15 31 33 30 18-1 30-16 29-34C80 32 67 21 51 20Z"
        fill="#fffdf8"
      />
      <path d="M49 25v4M74 50h-4M50 76v-4M25 51h4" strokeWidth="3.1" />
      <path
        d="m33 33 1.4 1.3M67 33l-1.6 1.4m1.9 32.8-1.6-1.5m-32.5 2 1.4-1.4"
        strokeWidth="2.3"
        stroke="#5b889b"
      />
      <path className="clock-hand" d="M50 50 49.7 36" strokeWidth="4.3" style={turn(hour)} />
      <path className="clock-hand" d="M50 54 50.3 30" strokeWidth="3" stroke="#d7365c" style={turn(minute)} />
      <circle cx="50" cy="50" r="3.3" fill="#ffda7c" strokeWidth="2" />
    </svg>
  )
}
