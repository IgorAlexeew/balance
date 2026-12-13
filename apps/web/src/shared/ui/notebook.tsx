import { useContext, useRef } from 'react'
import { CoverContext, couple } from '@/shared/lib/cover'
import { animateUnlessReduced } from '@/shared/lib/motion'

export function Characters() {
  const { id, children } = useContext(CoverContext)?.cover ?? couple
  const file = id + '.webp'
  const lastDrawing = useRef(id)
  const revealStroke = useRef<Animation | null>(null)
  function reveal(image: HTMLImageElement) {
    if (lastDrawing.current === id) return
    lastDrawing.current = id
    revealStroke.current?.cancel()
    // Keep the previous image until the new one has loaded. Only the wet edge moves.
    const mask = 'linear-gradient(99deg, #000 42%, #0006 54%, #0008 56%, #0005 60%)'
    revealStroke.current = animateUnlessReduced(
      image,
      {
        maskImage: [mask, mask],
        maskSize: ['270% 100%', '270% 100%'],
        maskPosition: ['100% 0', '0 0'],
      },
      { duration: 280, easing: 'cubic-bezier(.18,.67,.23,1)' },
    )
  }
  return (
    <img
      className="nb-characters"
      data-large={children >= 6}
      sizes="min(62vw, 444px)"
      srcSet={`/notebook/portraits/small/${file} 304w, /notebook/portraits/medium/${file} 528w, /notebook/portraits/${file} 1008w`}
      src={'/notebook/portraits/' + file}
      alt=""
      onLoad={(event) => reveal(event.currentTarget)}
    />
  )
}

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
      <path d="M4 26Q10 12 17 4M19 34q12-7 24-10M24 46l17 1" />
    </svg>
  )
}

export function Brand() {
  return (
    <span className="nb-brand">
      <img src="/favicon.svg" width="38" height="38" alt="" />
      Баланс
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
        {scope && <p>{scope}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  )
}

/** A shallow stroke above section titles and the action, without a second row behind the date. */
export function ChapterWash() {
  return (
    <svg className="chapter-wash" aria-hidden="true" viewBox="0 0 580 120" preserveAspectRatio="none">
      <g filter="url(#cover-grain)">
        <path fill="#d0effc" d="M-15-9H160C123 0 96 24 68 29C13 39 15 73-15 93Z" />
        <path fill="#ffe0e8" d="M428-12H594V85C549 10 501 67 428-12Z" />
      </g>
    </svg>
  )
}

/** Keep the paint behind the two corner controls, clear of the group portrait. */
export function PaperCorners({ timer = false }: { timer?: boolean }) {
  return (
    <div aria-hidden="true" className="paper-corners">
      <svg viewBox="0 0 580 260" preserveAspectRatio="none">
        <g filter="url(#cover-grain)">
          <path
            fill="#afe1f6"
            d={
              timer
                ? 'M-17-20H151C103 4 120 58 76 85C45 104 8 99-17 129Z'
                : 'M-18-20H152C123 3 114 23 103 51C91 83 63 101 40 112C16 123 0 135-18 159Z'
            }
          />
          <path
            fill="#ffd2de"
            d={
              timer
                ? 'M421-22H600V176C575 137 549 132 515 110C470 77 491 24 421-22Z'
                : 'M418-21H600V156C573 120 522 120 494 85C470 55 482 26 418-21Z'
            }
          />
        </g>
      </svg>
      <svg viewBox="0 690 580 110" preserveAspectRatio="none">
        <g filter="url(#brushwash)">
          {timer ? (
            <>
              <path fill="#9ed8f1" d="M-11 713c27 33 54 43 85 53 30 9 51 27 62 43H-17Z" />
              <path fill="#f6c0ca" d="M592 691c-13 13-23 35-44 52-24 20-74 24-110 32-31 7-67 16-92 37h252Z" />
            </>
          ) : (
            <>
              <path fill="#f6c0ca" d="M-15 732c34 31 77 24 107 45 17 11 25 24 40 36H-22Z" />
              <path fill="#9ed8f1" d="M598 702c-31 3-38 41-66 56-30 17-72 9-108 24l-45 30h222Z" />
            </>
          )}
        </g>
      </svg>
    </div>
  )
}
