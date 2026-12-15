/** The light in the window belongs to the selected household. */
export function FamilyHouse() {
  return (
    <svg
      className="family-house"
      viewBox="0 0 116 108"
      aria-hidden="true"
      fill="none"
      stroke="#145077"
      strokeWidth="3.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="m13 93 6-7m0 11 8-11m-2 14 9-13m-2 15 10-13m-2 13 9-12m-2 13 11-14m-4 14 11-15m-4 15 10-14m-3 13 10-14m-1 13 8-12m-1 10 5-7"
        stroke="#83c4db"
        strokeWidth="1.85"
      />
      <path fill="#79cdef" d="M75 41V16q0-2 2-2l10-.2q2 .1 2 2L88 43Z" />
      <path fill="#ddf5fc" d="M20 46 58 16l37 33-1 37q-.2 6-6 6.4-27 2-63 .2-5 0-5-7Z" />
      <path fill="#9dddfa" stroke="none" d="m22 52 35-31 36 33-.2 8-36-30-35 28Z" />
      <path
        fill="#fe89a5"
        stroke="#942951"
        d="M9 49Q26 29 51 9q6-5 12-.5 23 19 43 40l-8 9Q77 38 57 20 34 39 15 57Z"
      />
      <path d="M18 45Q33 29 54 12" stroke="white" strokeWidth="2.8" />
      <path d="m76 28-1 6m6-2-1 6m6-1-2 5m7 0-2 6m7-2-2 7" stroke="#ce496c" strokeWidth="1.9" />
      <path fill="#73c9f3" d="M32 92V65q0-10 10-10 10-.4 10 10l.3 28" />
      <path d="M37 67q0-7 4-7" stroke="white" />
      <path d="m46 76 1-.2" strokeWidth="4" />
      <path className="house-light" d="M64 59q0-4 4-4h12q4 0 4 4v13q0 4-4 4H67q-3 0-3-3Z" />
      <path d="M74 56v19m-9-9 18-.5" strokeWidth="2.3" />
      <path d="m65 85 5-7m0 8 5-7m0 7 6-7m0 6 6-8m-1 10 3-4" stroke="#70b6d2" strokeWidth="1.5" />
      <path
        fill="#ff7f9e"
        stroke="#ab3156"
        strokeWidth="2.1"
        d="M57 51q-12-8-8-13 3-4 8 1 4-6 8-2 5 5-8 14Z"
      />
      <g className="house-rays" stroke="#de8f15" strokeWidth="3.2">
        <path pathLength="1" d="m100 69 11-2" />
        <path pathLength="1" d="m99 62 8-5" />
        <path pathLength="1" d="m100 77 9 2" />
      </g>
    </svg>
  )
}
