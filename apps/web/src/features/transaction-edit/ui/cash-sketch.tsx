/** Only wet the paper when the number becomes a valid amount. More digits
 * leave the drawing in place, so typing does not restart the highlight. */
export function CashSketch({ filled }: { filled: boolean }) {
  return (
    <svg
      className="cash-sketch"
      data-filled={filled}
      viewBox="0 0 114 77"
      fill="none"
      aria-hidden="true"
      stroke="#11496e"
      strokeWidth="2.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M9 65Q23 50 89 56C105 58 113 69 85 72S-1 75 9 65"
        fill="#d9f1fb"
        stroke="none"
        filter="url(#brushwash)"
      />
      <g transform="rotate(-12 39 40)">
        <path fill="#f3fbff" d="M8 16Q11 14 67 16L70 54Q26 57 8 55Z" />
        <path fill="#b9ddf1" d="M8 16H67l.3 7L8 21Z" />
      </g>
      <g transform="rotate(5 42 46)">
        <path fill="#fdfcf8" d="M9 26Q42 24 77 25L76 63Q45 62 8 64Z" />
        <path className="cash-note" stroke="none" fill="#9ce6c8" d="M10 27Q42 25 76 26L75 62Q45 61 9 63Z" />
        <path
          stroke="#267865"
          strokeWidth="2"
          d="M15 37q6 .5 7-6l42-1q.3 6 7 6l-.8 16q-5-.4-7 6l-42 .4q-.6-5-6-5Z"
        />
        <path d="M32 44C32 29 54 30 55 43S32 59 32 44Z" fill="#268465" stroke="#19634f" strokeWidth="1.8" />
        <path d="m41 50-.2-12c10-1 9 7 1 6h-3m0 3 6-.1" stroke="#fff" strokeWidth="1.9" />
        <path d="m20 46 3-5m0 5 3-5m34 5 3-5" stroke="#267865" strokeWidth="1.8" />
      </g>
      <path fill="#ffe2a6" d="M58 48C56 23 89 14 100 34S89 77 69 68Q60 63 58 48Z" />
      <path fill="#fffdf3" d="M60 42C60 20 89 14 99 32S90 69 72 61Q60 55 60 42Z" />
      <path
        className="cash-coin"
        stroke="none"
        fill="#ffd46c"
        d="M61 42C61 21 88 16 98 33S90 68 72 60Q61 54 61 42Z"
      />
      <path
        strokeWidth="1.7"
        stroke="#b86022"
        d="M69 47Q64 37 74 31M96 42Q95 53 85 56M72 63l.8 4m5-2v3m5-3v3m4-4v3"
      />
      <path stroke="#104769" strokeWidth="3" d="m79 52-.3-19c15-2 15 11 .2 10H75m0 4 11-.1" />
      <g className="coin-rays" stroke="#db5178" strokeWidth="3.3">
        <path pathLength="1" d="m96 18 7-9" />
        <path pathLength="1" d="m85 14 2-10" />
        <path pathLength="1" d="m103 26 8-4" />
      </g>
    </svg>
  )
}
