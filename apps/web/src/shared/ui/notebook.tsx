import { useId } from 'react'
import { BrandMark } from './brand-mark'
import { Menu } from './pen-icons'
import { PenTrace } from './pen-trace'
import { InkText } from '@/shared/ui/ink-text'
export { Characters } from './characters'

export function Sparks() {
  return (
    <svg
      viewBox="0 0 48 51"
      className="nb-sparks"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.3"
      strokeLinecap="round"
    >
      <path pathLength="1" d="M4 26Q10 12 17 4" />
      <path pathLength="1" d="M19 34q12-7 24-10" />
      <path pathLength="1" d="M24 46l17 1" />
    </svg>
  )
}

/** A short stroke behind the symbol. The larger touch target stays transparent at the page edge. */
export function CornerStroke() {
  const clip = useId()
  return (
    <svg className="corner-stroke" viewBox="0 0 48 36" aria-hidden="true" focusable="false">
      <clipPath id={clip}>
        <path d="M3 16Q12 11 30 7L24 9L41 6L39 8L44 8L41 11L46 10L45 14L41 16L45 16L43 21Q30 22 17 27L23 24L6 29L8 26L3 26L5 23L1 24L4 20L2 20L6 17ZM9 12L19 9L15 11L7 14ZM26 26Q36 22 42 23L36 24Z" />
      </clipPath>
      <g clipPath={'url(#' + clip + ')'}>
        <PenTrace d={['M-4 18Q22 10 51 6', 'M51 15Q24 17-4 26', 'M0 34Q22 26 49 19']} width={10} />
      </g>
    </svg>
  )
}

export function MenuMark() {
  return (
    <Menu>
      <PenTrace
        d={['M3.5 12.1Q9 11.9 15.1 12.8', 'M3.6 5.9Q9 5.3 20.1 5.9', 'M3.7 19.1Q11 18.3 20.3 18.9']}
        color="var(--raspberry)"
        width={5}
      />
    </Menu>
  )
}

export function Brand() {
  return (
    <span className="nb-brand">
      <BrandMark />
      <span className="brand-name">Баланс</span>
    </span>
  )
}

export function PageHeading({
  title,
  scope,
  children,
}: {
  title: string
  scope?: string
  children?: React.ReactNode
}) {
  return (
    <header className="page-heading">
      <div>
        <h1 tabIndex={-1}>{title}</h1>
        {scope && (
          <p>
            <InkText>{scope}</InkText>
          </p>
        )}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  )
}

/** Keep the paint behind the two corner controls, clear of the group portrait. */
export function PaperCorners({ timer = false }: { timer?: boolean }) {
  return (
    <div aria-hidden="true" className="paper-corners">
      <svg viewBox="0 0 580 260" preserveAspectRatio="none">
        <path
          filter="url(#cover-grain)"
          fill="#afe1f6"
          d={
            timer
              ? 'M-17-20H151C103 4 120 58 76 85C45 104 8 99-17 129Z'
              : 'M-18-20H152C123 3 114 23 103 51C91 83 63 101 40 112C16 123 0 135-18 159Z'
          }
        />
        <path
          filter="url(#cover-grain)"
          fill="#ffd2de"
          d={
            timer
              ? 'M421-22H600V176C575 137 549 132 515 110C470 77 491 24 421-22Z'
              : 'M418-21H600V156C573 120 522 120 494 85C470 55 482 26 418-21Z'
          }
        />
      </svg>
    </div>
  )
}
