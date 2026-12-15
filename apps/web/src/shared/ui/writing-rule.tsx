/** Draw at the bottom of the field so the pen has the same width on a
 * single digit, a full line and a growing paragraph. */
export function WritingRule() {
  return (
    <svg
      className="writing-rule"
      viewBox="0 0 360 8"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        className="ruled-line"
        d="M1 4.7C51 3.2 94 4.8 131 4.2S227 3.3 260 3.9Q319 4.7 359 3.5"
        vectorEffect="non-scaling-stroke"
      />
      <path
        className="written-line"
        fill="currentColor"
        d="M0 5.2Q22 2.4 78 3L69 3.7C151 4.8 205 .6 284 2.6L278 2Q321 2.9 360 2.4L350 3.8 357 4.1C334 6.4 246 4 216 5.2L222 4.6Q182 6 95 5.8L105 6.3C49 5.5 31 4.4 0 5.2ZM18 3.2Q42 1.8 52 2.4L23 3.5ZM219 6L275 5.4 259 6.6Z"
      />
    </svg>
  )
}
