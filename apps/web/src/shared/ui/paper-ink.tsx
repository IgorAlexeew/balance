// Reuse the demo's actual pencil paths, including the unequal distances between the strokes.
export function PaperInk() {
  return (
    <svg className="paper-ink" width="0" height="0" aria-hidden="true">
      <defs>
        <g id="project-bristles" fill="none" stroke="currentColor" strokeLinecap="round">
          <path
            strokeWidth="3.5"
            d="M-8 48Q27 18 68 1M-4 71Q47 27 104-1M2 87Q48 45 135-2M-5 108Q57 53 153 6M447 129Q510 85 606 61M477 134Q535 95 609 80M512 132Q565 105 610 99"
          />
          <path
            strokeWidth="1.5"
            d="M-6 37Q33 8 48-1M-4 83Q61 25 111 2M14 113Q61 66 103 47M425 132Q522 64 607 51M471 119Q544 77 605 68M537 133Q569 116 608 109"
          />
        </g>
        <pattern
          id="project-active-fill"
          width="1"
          height="1"
          viewBox="0 0 600 130"
          preserveAspectRatio="none"
        >
          <rect width="600" height="130" fill="#135780" />
          <use href="#project-bristles" color="#acdff1" opacity=".27" />
        </pattern>
        <pattern id="project-next-fill" width="1" height="1" viewBox="0 0 600 130" preserveAspectRatio="none">
          <rect width="600" height="130" fill="#c4e8f8" />
          <use href="#project-bristles" color="#468aa8" opacity=".27" />
        </pattern>
        <pattern
          id="project-later-fill"
          width="1"
          height="1"
          viewBox="0 0 600 130"
          preserveAspectRatio="none"
        >
          <rect width="600" height="130" fill="#edf3f4" />
          <use href="#project-bristles" color="#759aa8" opacity=".23" />
        </pattern>
        <pattern id="project-done-fill" width="1" height="1" viewBox="0 0 600 130" preserveAspectRatio="none">
          <rect width="600" height="130" fill="#d5eee1" />
          <use href="#project-bristles" color="#57927b" opacity=".25" />
        </pattern>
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
        <filter id="ink-edge" x="-10%" y="-20%" width="120%" height="140%" colorInterpolationFilters="sRGB">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".028 .049"
            numOctaves="1"
            seed="4"
            result="pressure"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="pressure"
            scale="2.2"
            xChannelSelector="R"
            yChannelSelector="G"
            result="ink"
          />
          <feGaussianBlur in="ink" stdDeviation=".44" />
        </filter>
        <linearGradient id="coral-outline-fill" x2="100%" y2="45%">
          <stop stopColor="#e7616a" />
          <stop offset=".63" stopColor="#e96269" />
          <stop offset="1" stopColor="#e25865" />
        </linearGradient>
        <pattern id="hover-hatch-gray" href="#hover-hatch">
          <use href="#hover-hatch-ground" fill="#efeeec" />
          <use href="#hover-hatch-strokes" color="#807d75" />
        </pattern>
        <pattern id="add-hatch" href="#hover-hatch">
          <use href="#hover-hatch-strokes" color="#68b4cd" />
        </pattern>
        <radialGradient id="add-hatch-fade">
          <stop offset=".18" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="add-hatch-center" maskContentUnits="objectBoundingBox">
          <rect width="1" height="1" fill="url(#add-hatch-fade)" />
        </mask>
        <pattern
          id="task-in-progress-fill"
          width="1"
          height="1"
          viewBox="0 0 360 58"
          preserveAspectRatio="none"
        >
          <rect width="360" height="58" fill="#135780" />
          <g fill="#fff" opacity=".30">
            <path d="M-4 53C2 38 18 13 21 4C21 14 9 38-4 58ZM7 61C16 49 23 36 29 27C28 38 16 55 10 61ZM21 61C24 53 36 35 41 21C42 32 29 55 25 61Z" />
            <path
              opacity=".85"
              d="M34 60C42 50 45 40 52 30C53 39 43 52 39 60ZM58 57C62 50 68 41 72 30C73 40 65 52 63 57Z"
            />
            <g fill="none" stroke="#fff" strokeLinecap="round">
              <path strokeWidth="1.65" d="M-1 29Q9 15 12 5M13 46Q26 28 32 10M25 45Q35 28 40 16" />
              <path
                opacity=".72"
                strokeWidth=".9"
                d="M46 54Q53 45 57 35M55 53Q62 43 66 34M72 54Q78 46 80 41"
              />
              <path opacity=".58" d="M82 53Q87 46 88 42M93 53l3-6" />
            </g>
          </g>
        </pattern>
        <g id="longitudinal-strokes" fill="currentColor">
          <path d="M138 6C178 7 208 2 254-1C221 5 177 9 138 6Z" />
          <path opacity=".8" d="M191 11C237 8 277 8 324-1C305 6 244 13 191 11Z" />
          <path d="M72 58C113 54 169 51 225 54C175 56 120 55 72 61Z" />
          <path opacity=".78" d="M141 57C178 53 250 55 307 49C291 53 234 59 141 59Z" />
          <path d="M310 58C327 56 351 49 363 43L365 47C348 54 332 58 310 58Z" />
          <g fill="none" stroke="currentColor" strokeLinecap="round">
            <path
              opacity=".68"
              strokeWidth="1.35"
              d="M82 5Q119 3 153 5M212 6Q253 4 286 1M307 9Q335 6 359-.5M55 55Q83 51 109 52M238 52Q278 51 301 47"
            />
            <path
              opacity=".82"
              strokeWidth=".85"
              d="M155 11Q176 12 201 9M286 11Q321 9 341 5M29 55Q42 54 54 52M108 56Q144 53 167 53M311 53Q330 49 342 44"
            />
          </g>
        </g>
        <pattern id="timer-ready-fill" width="1" height="1" viewBox="0 0 360 58" preserveAspectRatio="none">
          <rect width="360" height="58" fill="#c4e8f8" />
          <use href="#longitudinal-strokes" color="#064977" opacity=".18" />
        </pattern>
        <g id="task-corner-blue">
          <path d="M-3 29L3 32 5 35 9 34 12 39 16 40 17 44 21 45 24 50 28 51 31 59H-3Z" />
          <path opacity=".5" d="M-2 25 4 31 8 32 11 38 16 38 20 44 23 48 26 49 30 55 31 59H-2Z" />
        </g>
        <g id="task-corner-pink">
          <path d="M322 59 326 55 332 54 337 50 342 49 346 45 352 43 355 39 362 33V60Z" />
          <path opacity=".45" d="M315 60 321 56 328 56 333 52 339 51 344 47 350 46 354 40 362 36V60Z" />
        </g>
        <pattern id="task-next-fill" width="1" height="1" viewBox="0 0 360 58" preserveAspectRatio="none">
          <rect width="360" height="58" fill="#fff" />
          <use href="#task-corner-blue" fill="#b5e7f8" />
          <use href="#task-corner-pink" fill="#f6becd" />
        </pattern>
        <pattern id="task-later-fill" width="1" height="1" viewBox="0 0 360 58" preserveAspectRatio="none">
          <rect width="360" height="58" fill="#fff" />
          <use href="#task-corner-blue" fill="#dceff5" />
          <use href="#task-corner-pink" fill="#f8e2e7" />
        </pattern>
        <g id="completed-strokes" fill="currentColor">
          <path d="M0 8C12 3 25 1 38 3C25 4 13 7 0 10Z" />
          <path opacity=".78" d="M9 18C19 13 30 12 42 13C31 15 20 17 9 20Z" />
          <path d="M2 38C12 33 22 32 31 34C21 35 12 38 2 40Z" />
          <path opacity=".72" d="M21 52C30 48 40 47 49 49C39 50 30 53 21 54Z" />
          <path d="M320 6C331 2 343 2 360 5C344 4 333 5 320 8Z" />
          <path opacity=".8" d="M333 16C342 12 351 12 360 14C351 14 343 16 333 18Z" />
          <path d="M339 35C347 32 354 32 361 34C354 34 347 36 339 37Z" />
          <path opacity=".7" d="M315 51C326 47 337 47 347 49C335 50 326 52 315 53Z" />
          <g fill="none" stroke="currentColor" strokeLinecap="round">
            <path
              opacity=".72"
              strokeWidth=".9"
              d="M3 13Q17 7 30 7M5 43Q17 37 27 37M326 11Q341 7 355 8M334 41Q346 37 359 38"
            />
            <path
              opacity=".55"
              strokeWidth=".65"
              d="M15 24Q25 20 35 21M324 27Q336 23 348 24M30 56Q39 53 48 53M309 4Q319 1 328 2"
            />
          </g>
        </g>
        <pattern id="task-done-fill" width="1" height="1" viewBox="0 0 360 58" preserveAspectRatio="none">
          <rect width="360" height="58" fill="#fcfffd" />
          <use href="#task-corner-blue" fill="#cfeadc" />
          <use href="#task-corner-pink" fill="#dfefe5" />
        </pattern>
        <pattern id="badge-done-fill" width="1" height="1" viewBox="0 0 360 58" preserveAspectRatio="none">
          <rect width="360" height="58" fill="#cfeadc" />
          <use href="#completed-strokes" color="#1f5740" opacity=".20" />
        </pattern>
        <filter id="brushwash" x="-10%" y="-20%" width="120%" height="140%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".043 .2" numOctaves="3" seed="9" result="grain" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="grain"
            scale="5.5"
            xChannelSelector="R"
            yChannelSelector="G"
            result="paint"
          />
          <feMorphology in="paint" operator="erode" radius="6" result="core" />
          <feComposite in="paint" in2="core" operator="out" result="rim" />
          <feGaussianBlur in="rim" stdDeviation="2.4" result="soft-rim" />
          <feColorMatrix
            in="grain"
            type="matrix"
            values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 .26 .31 .13 0 -.13"
            result="bristles"
          />
          <feComposite in="bristles" in2="soft-rim" operator="in" result="rim-glints" />
          <feComposite in="rim-glints" in2="paint" operator="in" result="glints" />
          <feMerge>
            <feMergeNode in="paint" />
            <feMergeNode in="glints" />
          </feMerge>
        </filter>{' '}
        <symbol id="corners" viewBox="0 0 580 800">
          <path fill="#9ed8f1" d="M-18-20H179c-15 17-31 18-50 38-26 25-38 75-65 98-26 21-62 41-82 90Z" />
          <path
            fill="#f6c0ca"
            d="M593-32h-39c-18 31-9 50-35 79-21 23-62 34-66 69-3 20 14 31 18 57 6 31 25 53 66 56 30 2 42-13 61-32Z"
          />
          <path fill="#f6c0ca" d="M-15 732c34 31 77 24 107 45 17 11 25 24 40 36H-22Z" />
          <path fill="#9ed8f1" d="M598 702c-31 3-38 41-66 56-30 17-72 9-108 24l-45 30h222Z" />
        </symbol>
      </defs>
    </svg>
  )
}

// Static brush textures are pre-rendered from the SVGs in public/notebook.
export function PaintedWash() {
  return <i className="painted-wash" aria-hidden="true" />
}
