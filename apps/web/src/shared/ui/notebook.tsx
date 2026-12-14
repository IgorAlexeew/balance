import { useContext, useRef } from 'react'
import { CoverContext, couple } from '@/shared/lib/cover'
import { Menu } from './pen-icons'
import { PenTrace } from './pen-trace'
import { InkText } from '@/shared/ui/ink-text'
import { animateUnlessReduced } from '@/shared/lib/motion'

// Reveal the actual watercolour already in the portrait. The eyes and the
// children's faces above the wave remain completely still.
function revealWave(image: HTMLImageElement, family: boolean) {
  const edge = family ? 85 : 73
  const rim = [
    1, 2.5, 1.3, 0.1, -0.8, -1.35, -1.05, -0.2, 0.9, 1.4, 1.8, 1.5, 0.85, 0.75, -0.1, -0.6, 0.2, 1.4, 2.1, 2,
    0.8,
  ]
  const tip = (x: number) => {
    const paper = rim.map((offset, i) => `${Math.max(100 - i * 5, x)}% ${edge + offset}%`)
    return `polygon(-4% -2%,104% -2%,${paper.join(',')},${x}% ${edge}%,${x + 2.7}% ${edge + 3}%,${x - 1}% ${edge + 4}%,${x + 2}% ${edge + 6}%,${x - 2}% ${edge + 9}%,${x + 0.3}% ${edge + 10}%,${x - 3}% 102%,-4% 102%)`
  }
  return animateUnlessReduced(
    image,
    { clipPath: [-4, 23, 50, 77, 104].map(tip) },
    {
      delay: 45,
      duration: 410,
      easing: 'cubic-bezier(.15,.55,.3,1)',
      fill: 'backwards',
    },
  )
}

export function Characters() {
  const { id, children } = useContext(CoverContext)?.cover ?? couple
  const file = id + '.webp'
  const lastDrawing = useRef<string | null>(null)
  const revealStroke = useRef<Animation | null>(null)
  function reveal(image: HTMLImageElement) {
    if (lastDrawing.current === id) return
    const first = lastDrawing.current === null
    lastDrawing.current = id
    revealStroke.current?.cancel()
    if (first) {
      if (image.closest('.today-head,.book-cover')) revealStroke.current = revealWave(image, children > 0)
      return
    }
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
      <path pathLength="1" d="M4 26Q10 12 17 4" />
      <path pathLength="1" d="M19 34q12-7 24-10" />
      <path pathLength="1" d="M24 46l17 1" />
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
      <span className="brand-stamp" aria-hidden="true">
        <img src="/notebook/sunrise.svg" width="38" height="38" alt="" />
        <svg viewBox="0 0 48 48" fill="none" strokeLinecap="round" strokeWidth="2.1">
          <PenTrace
            d={['M16 11l-2.7-3.5', 'M31 10l2.8-3.3', 'M13 16 8.6 14', 'M35 14.8l4.25-1.6']}
            color="#ffd3e0"
          />
          <path pathLength="1" d="M7 25.8C18 18 24 32.5 40 23.8" />
        </svg>
      </span>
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

/** A shallow stroke above section titles and the action, without a second row behind the date. */
export function ChapterWash() {
  return (
    <svg className="chapter-wash" aria-hidden="true" viewBox="0 0 580 120" preserveAspectRatio="none">
      <path filter="url(#cover-grain)" fill="#d0effc" d="M-15-9H160C123 0 96 24 68 29C13 39 15 73-15 93Z" />
      <path filter="url(#cover-grain)" fill="#ffe0e8" d="M428-12H594V85C549 10 501 67 428-12Z" />
    </svg>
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
      <svg viewBox="0 690 580 110" preserveAspectRatio="none">
        {timer ? (
          <>
            <path
              filter="url(#brushwash)"
              fill="#9ed8f1"
              d="M-11 713c27 33 54 43 85 53 30 9 51 27 62 43H-17Z"
            />
            <path
              filter="url(#brushwash)"
              fill="#f6c0ca"
              d="M592 691c-13 13-23 35-44 52-24 20-74 24-110 32-31 7-67 16-92 37h252Z"
            />
          </>
        ) : (
          <>
            <path
              filter="url(#brushwash)"
              fill="#f6c0ca"
              d="M-15 732c34 31 77 24 107 45 17 11 25 24 40 36H-22Z"
            />
            <path
              filter="url(#brushwash)"
              fill="#9ed8f1"
              d="M598 702c-31 3-38 41-66 56-30 17-72 9-108 24l-45 30h222Z"
            />
          </>
        )}
      </svg>
    </div>
  )
}
