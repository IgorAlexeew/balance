// Reuse the demo's actual pencil paths, including the unequal distances between the strokes.
export function PaperInk() {
  return (
    <svg className="paper-ink" width="0" height="0" aria-hidden="true">
      <defs>
        <g id="hover-hatch-lines">
          <g fill="currentColor">
            <path opacity=".5" d="M4 1C2.5 20 3.4 41 5.2 60q1.2 13-.2 21C5.4 64 2.2 50 1.7 31Q1.2 12 4 1Z" />
            <path
              opacity=".42"
              d="M15 10c-1.6 12 .9 24 .8 38q0 15-1.5 29c-.4-13 .2-23-.4-37C13 26 13 15 15 10Z"
            />
            <path
              opacity=".55"
              d="M28 2c-2.6 19-3.2 38-1.1 58q1.2 12 1.8 21c.8-13-.2-29-.5-45Q27.8 15 28 2Z"
            />
            <path
              opacity=".51"
              d="M45.5 20c-2.4 13-1.8 25-1.1 35q.5 11-.6 22C43 66 41.5 54 42 42q.4-15 3.5-22Z"
            />
            <path opacity=".45" d="M61 6c-1 9 1.4 20 2.4 34q1.5 17-.4 37c.1-16-.7-27-2.1-40Q58.9 14 61 6Z" />
          </g>
          <g fill="none" stroke="currentColor" strokeLinecap="round">
            <path opacity=".5" strokeWidth=".8" d="M9 3c1.3 19-1 34 .3 53m.1 6 1.1 16" />
            <path opacity=".4" strokeWidth="1.35" d="M21.4 4c-1 19-.5 34 .2 50" />
            <path opacity=".55" strokeWidth="1.05" d="M35 7c.9 13-1.2 29-.4 45q.4 14 .8 27" />
            <path opacity=".32" strokeWidth=".7" d="M40 2q-1.5 15-1.2 28M49 33q-.6 15 0 39" />
            <path opacity=".48" strokeWidth="1.15" d="M54 10c-.9 19 .6 39 .9 62" />
            <path opacity=".48" strokeWidth=".82" d="M69 2c.7 13-.5 29 .4 44m.1 6q.6 12 0 26" />
          </g>
        </g>
        <g id="hover-hatch-strokes">
          <use href="#hover-hatch-lines" />
          <use href="#hover-hatch-lines" transform="translate(0 164) scale(1 -1)" />
          <use href="#hover-hatch-lines" transform="translate(148 23) scale(-1 -1)" />
          <use href="#hover-hatch-lines" transform="translate(148 23) scale(-1 1)" />
          <use href="#hover-hatch-lines" transform="translate(148 187) scale(-1 -1)" />
          <use href="#hover-hatch-lines" x="148" y="-33" />
          <use href="#hover-hatch-lines" transform="translate(148 131) scale(1 -1)" />
          <use href="#hover-hatch-lines" x="148" y="131" />
        </g>
        <rect id="hover-hatch-ground" width="222" height="164" />
        <pattern
          id="hover-hatch"
          width="222"
          height="164"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(28) scale(1.06)"
        >
          <use href="#hover-hatch-ground" fill="#d9eff7" />
          <use href="#hover-hatch-strokes" color="#68b4cd" />
        </pattern>
        <pattern id="hover-hatch-light" href="#hover-hatch">
          <use href="#hover-hatch-strokes" color="#fff" opacity=".32" />
        </pattern>
        <pattern id="hover-hatch-running" href="#hover-hatch">
          <use href="#hover-hatch-ground" fill="#135780" />
          <use href="#hover-hatch-strokes" color="#fff" opacity=".32" />
        </pattern>
        <pattern id="hover-hatch-next" href="#hover-hatch">
          <use href="#hover-hatch-ground" fill="#c4e8f8" />
          <use href="#hover-hatch-strokes" color="#68b4cd" />
        </pattern>
        <pattern id="hover-hatch-done" href="#hover-hatch">
          <use href="#hover-hatch-ground" fill="#e7f8ef" />
          <use href="#hover-hatch-strokes" color="#6b9882" />
        </pattern>

        <radialGradient id="hover-hatch-front">
          <stop offset=".86" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  )
}

// Static brush textures are pre-rendered from the SVGs in public/notebook.
export function PaintedWash() {
  return <i className="painted-wash" aria-hidden="true" />
}
