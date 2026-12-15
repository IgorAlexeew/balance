import { useContext, useRef, useState } from 'react'
import { CoverContext, couple, coverStyles, type CoverStyle } from '@/shared/lib/cover'
import { animateUnlessReduced, pageMotion } from '@/shared/lib/motion'

// Follow the open pages or the blue swash in the artwork. Reveal the
// printed line without stretching it or moving a face above it.
function revealWave(image: HTMLImageElement, style: CoverStyle) {
  const rim =
    style.id === 'book'
      ? [91, 87, 85, 84, 84, 85, 86, 87, 89, 91, 92, 91, 89, 87, 86, 85, 84, 84, 85, 87, 91]
      : [87, 83, 80, 79, 78, 79, 80, 81, 83, 84, 85, 84, 83, 82, 81, 80, 79, 79, 81, 83, 87]
  const tip = (x: number) => {
    const edge = rim[Math.min(20, Math.max(0, Math.round((100 - x) / 5)))]!
    const paper = rim.map((y, i) => (100 - i * 5 > x ? `${100 - i * 5}% ${y}%` : `${x}% ${edge}%`))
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

type Drawing = { id: string; style: CoverStyle; large: boolean }

function directory({ style }: Drawing) {
  return '/notebook/portraits/' + style.id + '/'
}

// Two complementary masks move across the two prints. Keep an unpainted
// strip between them so that the faces never blend into each other.
function turnDrawing(previous: HTMLImageElement, next: HTMLImageElement) {
  const edge = [
    [-4, -1],
    [-1, 17],
    [-2, 25],
    [1, 47],
    [-0.8, 43],
    [2, 70],
    [1, 72],
    [5, 101],
  ] as const
  const sweep = (side: number) =>
    [-8, 108].map((x) => {
      const lip = edge.map(([dx, y]) => x + dx + (side ? 1.4 : 0) + '% ' + y + '%').join(',')
      return 'polygon(' + side + '% -1%,' + lip + ',' + side + '% 101%)'
    })
  const timing = { duration: 280, easing: 'cubic-bezier(.27,.58,.25,1)', fill: 'backwards' } as const
  const lift = animateUnlessReduced(previous, { clipPath: sweep(100) }, { ...timing, fill: 'forwards' })
  const ink = animateUnlessReduced(next, { clipPath: sweep(0) }, timing)
  return [lift, ink]
}

export function Characters() {
  const choice = useContext(CoverContext)
  const { id, children } = choice?.cover ?? couple
  const requested = { id, large: children >= 6, style: choice?.style ?? coverStyles[0] }
  const [shown, setShown] = useState<Drawing>(requested)
  // While the brush is moving, finish this pair of prints. Discard intermediate
  // requests and load only the last choice. A slow pending download can be replaced immediately.
  const [turning, setTurning] = useState<Drawing | null>(null)
  const next = turning ?? requested
  const initial = useRef(true)
  const intro = useRef<Animation | null>(null)

  async function reveal(image: HTMLImageElement, drawing: Drawing) {
    const previous = image.previousElementSibling
    if (!(previous instanceof HTMLImageElement)) {
      if (initial.current && image.closest('.today-head,.book-cover'))
        intro.current = revealWave(image, drawing.style)
      initial.current = false
      return
    }
    if (turning) return
    initial.current = false
    intro.current?.cancel()
    if (pageMotion.matches && previous.naturalWidth) {
      setTurning(drawing)
      const strokes = turnDrawing(previous, image)
      await Promise.allSettled(strokes.map((s) => s?.finished))
      if (!image.isConnected) return
    }
    setShown(drawing)
    setTurning(null)
  }

  function print(drawing: Drawing, current: boolean) {
    const base = directory(drawing)
    const file = drawing.id + '.webp'
    const src = base + file
    return (
      <img
        key={src}
        className={current ? 'nb-characters cover-print' : 'cover-print'}
        data-large={drawing.large}
        data-loading={(!current && !turning) || undefined}
        sizes="min(62vw, 444px)"
        fetchPriority={current ? 'auto' : 'high'}
        srcSet={`${base}small/${file} 304w, ${base}medium/${file} 528w, ${src} 1008w`}
        src={src}
        alt=""
        onLoad={(event) => void reveal(event.currentTarget, drawing)}
      />
    )
  }
  return (
    <span className="portrait-frame">
      {print(shown, true)}
      {(shown.id !== next.id || shown.style !== next.style) && print(next, false)}
    </span>
  )
}
