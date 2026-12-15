import { PenTrace } from './pen-trace'

function Note() {
  return (
    <>
      <path d="M1 4Q1 1 4 1L41 2Q44 2 44 5L43 69H1Z" fill="#9debc5" stroke="#154969" strokeWidth="3" />
      <path d="M7 47 7 12Q12 11 12 7l19 .6q1 5 7 5L37 53" stroke="#2b9a78" strokeWidth="2" />
      <path d="M10 26q.7-12.4 13-12C40 14 40 40 22 40Q10 38 10 26Z" fill="#2caa80" />
      <path
        d="M20.1 34.6 20 19.3Q30.3 18 29.5 23.8Q29.4 27.1 16.8 27.1m.2 3.9h8.3"
        stroke="white"
        strokeWidth="2.5"
      />
      <path d="M3.3 7 3 19M17 4l9 .3" stroke="#f8fff8" strokeWidth="2" />
    </>
  )
}

/** The seam, highlights and clasp follow the same folded edge as the small wallet in the menu. */
export function WalletDrawing() {
  return (
    <svg
      className="pocket-art"
      viewBox="0 0 174 174"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        stroke="#539cbc"
        opacity=".58"
        strokeWidth="1.9"
        d="M44 155l7-9m-3 12 9-11m-2 13 10-13m-4 14 12-15m-4 15 11-14m-4 14 13-16m-6 15 11-14m-4 13 13-16m-6 15 12-16m-4 15 10-13m-4 12 14-17m-6 16 11-14m-4 13 10-13m-3 12 12-15m-4 13 9-12m-2 11 8-11"
      />
      <g transform="rotate(-8 94 99)">
        <path
          stroke="#104466"
          strokeWidth="3.5"
          fill="#238fcb"
          d="M23 70Q20 51 41 50L134 49c7.3 0 13 4 13 11l1 51L25 119Z"
        />
        <path d="M28 66Q28 56 41 56l91-1q12-1 11 13l-1 32L30 107Z" fill="#104466" />
        <g transform="translate(36 33) rotate(-17)">
          <Note />
        </g>
        <g transform="translate(99 12) rotate(17)">
          <Note />
        </g>
        <path
          d="M24 96q3 48 13 51 18 9 101 2 14-1 15-12l-.7-49Z"
          fill="#2079a8"
          stroke="#164465"
          strokeWidth="3.4"
        />
        <path
          fill="#59bff1"
          stroke="#0f4064"
          strokeWidth="3.5"
          d="M23 65Q27 74 52 73L138 70q12-1 13 11l1.5 46c.4 11-3.5 17.4-16.5 18q-54 4.5-95 .6c-12-.7-16-5.8-16.4-17.5Z"
        />
        <path
          fill="#2399d1"
          d="M26.9 91Q45 143 119 125l30.7-12.8Q155 144 137 143q-70 5-95 1c-12-1-15.5-8-15.1-20Z"
        />
        <path
          d="m32 121 8-14m-8 22 15-26m-11 30 16-28m-11 31q9-14 15-26m-10 28 11-19m-4 20 7-13m-1 14 6-10m.6 10 4-7m5 7 3-5"
          stroke="#1879ac"
          strokeWidth="1.5"
        />
        <path d="M29 79Q42 83 61 80m6-.2 22-1M31 85l.6 12" stroke="#e9fbff" strokeWidth="3.2" />
        <path
          d="M97 78.9Q152 73.1 144 87M36 135q11 10 99 2.4 11-1 10-11"
          stroke="#d4f7ff"
          strokeWidth="2.4"
          strokeDasharray="5 6"
        />
        <path d="M111 99q47-5 47-3l1 26q-56 12-65-1c-6-10 1-21 17-22" fill="#196394" />
        <path
          d="M108 92q26-.7 46-3c8-1 8 25 3 29l-49 3c-19 0-23-27 0-29Z"
          fill="#fa698e"
          stroke="#143f62"
          strokeWidth="3.4"
        />
        <path d="M94 108q6 8 17 6l47-4q1 6-4 7l-43 2c-10 1-15-3-17-11Z" fill="#ce3869" />
        <path d="m119 96.2 20.6-1.6m5.8-.7 6.7-.3" stroke="#ffe8ec" strokeWidth="3" />
        <path d="m127 114 4-6m1 6 6-10m-1 10 7-12m-1 11 5-8m.6 7 3-5" stroke="#ce3869" strokeWidth="1.4" />
        <path
          d="M118 106c.3 12-17.5 13.2-17.4.4.2-11.9 16.1-12 17.4-.4Z"
          fill="#94e9ff"
          stroke="#175278"
          strokeWidth="2.5"
        />
        <path d="M105 105q1-3.5 5.2-3.8" stroke="white" strokeWidth="3.5" />
        <PenTrace
          d={[
            'M39.5 136q19 7 95 1.4 11-1 10-11',
            'M119 96.9Q135 95 148 94.2',
            'M155 81q-1-10-10-11.4 9-1 10-12.6 1.5 10 10 12.6-9 1.4-10 11.4',
          ]}
          color="white"
          width={3.5}
        />
      </g>
    </svg>
  )
}
