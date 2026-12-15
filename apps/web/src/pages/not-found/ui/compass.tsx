export function Compass() {
  return (
    <svg
      className="lost-compass"
      viewBox="0 0 140 156"
      stroke="#154d6d"
      strokeWidth="4"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path
        d="M37 134l-6 10m18-9-8 12m19-8-7 11m19-11-8 12m19-11-7 10m18-12-5 9m15-13-5 9"
        stroke="#77bcd6"
        strokeWidth="3"
      />
      <g transform="rotate(13 70 84)">
        <path d="M56 19C55 3 81 0 83 16C86 33 56 34 56 19Z" strokeWidth="11" />
        <path d="M56 19C55 3 81 0 83 16C86 33 56 34 56 19Z" stroke="#ffbe47" strokeWidth="4.3" />
        <path d="M58 31L59 23Q68 20 82 22L83 30Z" fill="#ffcf60" />
        <path d="M127 77C132 116 106 142 73 143C18 144 6 104 13 77Z" fill="#177dad" />
        <path d="M32 126l8-6m0 12 11-8m1 13 10-9m4 10 8-7" stroke="#70cdf9" strokeWidth="2" />
        <path d="M69 26C145 23 149 131 73 134C-3 136-13 30 69 26Z" fill="#5bc9f5" />
        <path d="M25 57Q31 42 51 35M58 33L64 32" stroke="#fff" />
        <path
          d="M70 37C130 37 135 119 73 123C10 127 4 38 70 37Z"
          fill="#fffdf8"
          stroke="#2b82ad"
          strokeWidth="2"
        />
        <path className="compass-dial" pathLength="1" d="M70 37C130 37 135 119 73 123C10 127 4 38 70 37Z" />
        <path d="M70 44V53M106 80H100M70 115V107M33 81H40" />
        <path d="M44 55l3 3m46-1 3-3m-1 52-3-3m-47 2 3-3" stroke="#5696b8" strokeWidth="2.7" />
        <path d="M60 76L100 61L78 91Z" fill="#fd6384" stroke="#be2d50" strokeWidth="2.8" />
        <path d="M78 91L41 101L60 76Z" fill="#4ab7f0" strokeWidth="2.8" />
        <path
          className="compass-needle"
          pathLength="1"
          d="M94 65L70 82L47 98"
          stroke="#fff"
          strokeWidth="2.7"
        />
        <circle cx="69" cy="82" r="7" fill="#ffcf60" strokeWidth="3" />
      </g>
      <path d="M22 30l-8-9M33 22l-5-14M45 18l1-8" stroke="#f55c82" strokeWidth="5" />
    </svg>
  )
}
