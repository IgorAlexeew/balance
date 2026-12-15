import { PenTrace } from './pen-trace'

const wave = 'M9 34C20 25 33 46 51 30'

/** The app icon carries the same sunrise on its paper backing. */
export function BrandMark() {
  return (
    <span className="brand-stamp" aria-hidden="true">
      <svg viewBox="0 0 58 51" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.8">
        <use href="/notebook/balance.svg#sunrise" />
        <PenTrace
          d={['M8 21Q3 19 2 17', 'M15 12 11 7', 'M27 6l-.3-4', 'M39 10l4-6', 'M48 18l6-3']}
          color="#ffb745"
        />
        <PenTrace d={wave} color="white" />
        <path pathLength="1" d={wave} />
      </svg>
    </span>
  )
}
