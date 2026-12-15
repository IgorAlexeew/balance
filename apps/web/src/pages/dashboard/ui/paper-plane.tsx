import { useId } from 'react'

/** One continuous pencil line reveals the dashed trail. The plane and
 * the hatching under its wing keep their position throughout the stroke. */
export function PaperPlane({ finished }: { finished: boolean }) {
  const id = useId()
  const trail = 'M15 103C47 133 105 130 134 99C165 66 138 47 118 68C93 97 158 137 224 87'
  return (
    <svg
      className="day-flight"
      viewBox="0 0 406 146"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        filter="url(#brushwash)"
        fill={finished ? '#dff6ec' : '#daf3ff'}
        d="M92 93Q87 55 124 48C165 32 221 57 267 37Q326 17 342 52Q355 79 333 97C317 112 266 105 239 112Q145 135 104 112Q94 105 92 93Z"
      />
      <g stroke="#165071">
        <g strokeWidth="2.6">
          <path fill="#ffda77" d="M60 69C56 55 64 37 83 36Q109 36 109 63L105 78Z" />
          <path stroke="#de8a34" strokeWidth="1.8" d="M93 57l7-9m-3 15 6-10m-3 14 5-9" />
          <path stroke="#fff" strokeWidth="3.8" d="M68 55q2-9 12-11" />
          <g className="sunbeams" stroke="#f29a49" strokeWidth="3.6">
            <path pathLength="1" d="M49 49l-9-5" />
            <path pathLength="1" d="m60 36-6-9" />
            <path pathLength="1" d="M80 27l-1-12" />
            <path pathLength="1" d="M100 30l4-9" />
            <path pathLength="1" d="m116 44 8-5" />
          </g>
          <path
            fill="white"
            d="M31 84C17 84 19 67 34 68C39 51 65 48 73 66Q85 61 91 74C108 68 112 86 99 86C84 84 45 87 31 84Z"
          />
          <path stroke="#90cfe8" strokeWidth="2.3" d="M31 79Q37 81 64 80M66 95l12-.5m-38-1 16 1m-2 7 11 1" />
          <path
            fill="white"
            d="M312 112C303 114 299 98 316 98Q321 84 334 91C344 69 372 77 372 94Q389 93 383 108Q381 114 367 112L344 111Z"
          />
          <path stroke="#90cfe8" strokeWidth="2.3" d="M335 106q17 1 36 0m-53 16 23-.5m10 0 13 1m-28 6h12" />
        </g>
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="46" width="237" height="96">
          <path className="flight-trace" d={trail} stroke="white" strokeWidth="8" pathLength="1" />
        </mask>
        <path d={trail} strokeWidth="3.2" strokeDasharray="5 8" stroke="#1b78a5" mask={'url(#' + id + ')'} />
        <g strokeWidth="3.5">
          <path fill="#67caec" d="M221 75Q273 44 318 17Q306 43 244 112Z" />
          <path fill="#16496c" d="M244 112L240 86L265 94Z" />
          <path fill="#fbfeff" d="M177 54C215 44 280 26 318 17L221 75Z" />
          <path fill="#fff" d="M239 84Q280 51 318 17C311 40 301 83 292 111Z" />
          <path stroke="#ec5275" d="M200 56l38-12M299 56l-13 42" strokeWidth="4.3" />
          <path stroke="#2588ac" strokeWidth="1.8" d="M225 77l25-16m-21 22 17-11m-14 16 4-3" />
          <path stroke="#8bd0e5" strokeWidth="2.2" d="M249 82l32-26m-21 31 19-16m-14 18 11-9" />
          <path stroke="#fff" strokeWidth="1.8" d="M237 76l33-24" />
        </g>
        <g className="flight-sparks" stroke="#f35f80" strokeWidth="4.2">
          <path pathLength="1" d="M338 27l12-1.6" />
          <path pathLength="1" d="M337 39l18 3" />
          <path pathLength="1" d="M333 50l11 6" />
        </g>
        <path
          stroke="#46a3ca"
          strokeWidth="2.65"
          d="M166 24q6-1 10 5 1-7 9-9M188 10q4 0 7 4 2-5 7-6M267 124l13 0m-6 7 19-1"
        />
      </g>
    </svg>
  )
}
