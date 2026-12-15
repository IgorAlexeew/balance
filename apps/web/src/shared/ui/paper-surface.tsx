import { bindHatch } from '@/shared/lib/hatch'
import { bindBrush, brushDashes, brushOffset, type Stroke } from '@/shared/lib/brush'
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import {
  buildOutlinePath,
  buildPaperTagPath,
  buildTaskCardPath,
  createOutlineProfile,
  tabPaint,
  taskCardTabGeometry,
} from '@/shared/lib/paper-geometry'

export function PaperSurface({
  shape = 'slip',
  seed,
  hover = true,
  trace = false,
}: {
  shape?: 'tag' | 'card' | 'slip' | 'sheet'
  seed: string
  hover?: boolean
  trace?: boolean
}) {
  const mask = useId()
  const ref = useRef<SVGSVGElement>(null)
  useLayoutEffect(() => {
    const svg = ref.current!
    const target = svg.parentElement!
    const profile = createOutlineProfile(seed)
    const tab = shape === 'card' ? target.querySelector<HTMLElement>('.step-tab') : null
    const edge = svg.querySelector<SVGPathElement>('.paper-face')!
    const wave = svg.querySelector<SVGPathElement>('.paper-hatch')
    const line = svg.querySelector<SVGPathElement>('.paper-line')
    const tint = svg.querySelector<SVGPathElement>('.paper-tab')
    const hatch = wave ? bindHatch(target, svg.querySelector('circle')!, wave) : undefined
    const release = trace
      ? bindBrush(edge, (strokes) => edge.setAttribute('stroke-dasharray', brushDashes(strokes)))
      : undefined
    // Revealing a previously filtered ledger row doesn't change its outline.
    let width = 0,
      height = 0
    const update = (w: number, h: number) => {
      if (w < 3 || h < 3 || (!tab && width === w && height === h)) return
      width = w
      height = h
      const radius = parseFloat(getComputedStyle(target).borderTopLeftRadius) || 15
      const geometry = tab
        ? taskCardTabGeometry(w, h, radius, tab.offsetHeight, tab.offsetLeft, tab.offsetWidth)
        : null
      const outline =
        shape === 'tag'
          ? buildPaperTagPath(w, h, profile)
          : shape === 'card'
            ? buildTaskCardPath(w, h, radius, profile, geometry)
            : buildOutlinePath(w, h, radius, profile, shape === 'sheet')
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h)
      edge.setAttribute('d', outline)
      wave?.setAttribute('d', outline)
      hatch?.resize(w, h)
      if (!line || !tint) return
      const bodyTop = geometry?.bodyTop ?? 0
      line.setAttribute('d', buildOutlinePath(w - 9, h - bodyTop - 8, Math.max(8, radius - 4), profile))
      line.setAttribute('transform', 'translate(4.5 ' + (bodyTop + 4) + ')')
      tint.setAttribute('d', geometry ? tabPaint(geometry) : '')
      if (!geometry || !tab) return
      const { label } = geometry
      tab.style.setProperty('--tilt', label.angle + 'deg')
      tab.style.setProperty('--tab-x', label.centerX - tab.offsetLeft - tab.offsetWidth / 2 + 'px')
      tab.style.setProperty('--tab-y', label.centerY - tab.offsetTop - tab.offsetHeight / 2 + 'px')
      tab.style.setProperty('--max-size', label.maxFontSize + 'px')
    }
    const observer = new ResizeObserver((entries) => {
      const size = entries.find((entry) => entry.target === target)?.borderBoxSize?.[0]
      update(size?.inlineSize ?? target.offsetWidth, size?.blockSize ?? target.offsetHeight)
    })
    update(target.offsetWidth, target.offsetHeight)
    observer.observe(target, { box: 'border-box' })
    if (tab) observer.observe(tab)
    return () => {
      observer.disconnect()
      hatch?.destroy()
      release?.()
    }
  }, [shape, seed, hover, trace])
  return (
    <svg ref={ref} className="paper-surface" aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <path
        id={shape === 'sheet' ? mask + '-shape' : undefined}
        className="paper-face"
        pathLength="1"
        strokeDashoffset={trace ? brushOffset : undefined}
        strokeDasharray={trace ? brushDashes([]) : undefined}
        strokeLinecap={trace ? 'round' : undefined}
      />
      {shape === 'sheet' && <SheetMarks id={mask} />}
      {hover && (
        <>
          <mask id={mask} style={{ maskType: 'alpha' }}>
            <circle fill="url(#hover-hatch-front)" r="0" />
          </mask>
          <path className="paper-hatch" mask={'url(#' + mask + ')'} />
        </>
      )}
      {shape === 'card' && (
        <>
          <path className="paper-line" pathLength="1" />
          <path className="paper-tab" />
        </>
      )}
    </svg>
  )
}

// Short bands keep their depth while a form opens another row.
// The clipping path is the same one that draws the frame on resize.
function SheetMarks({ id }: { id: string }) {
  return (
    <>
      <clipPath id={id + '-edges'}>
        <use href={'#' + id + '-shape'} />
      </clipPath>
      <g className="note-edges" clipPath={'url(#' + id + '-edges)'}>
        <svg viewBox="0 0 360 28" width="100%" height="20" preserveAspectRatio="none">
          <path fill="currentColor" opacity=".54" d="M0 26C32 9 78 21 135 3L0 0Z" />
          <path fill="currentColor" d="M0 21C22 10 54 16 83 9L75 12L122 1H0Z" />
          <path
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            d="M30 18Q44 15 60 15m6-.5 6-1"
          />
        </svg>
        <g className="note-corner">
          <svg viewBox="0 0 360 26" width="100%" height="18" preserveAspectRatio="none">
            <path fill="currentColor" opacity=".65" d="M0 21Q19 22 42 13L38 15Q71 15 130 2L0 0Z" />
            <path fill="currentColor" d="M0 17Q21 19 52 9Q83 10 109 1L0 0Z" />
            <path
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              d="M20 22l6-6m2 6 6-7m1 5 5-6"
            />
          </svg>
        </g>
      </g>
    </>
  )
}

/** A moving tip covers the stationary, full-size hairs of the stroke. */
function brushWindow([start, end]: Stroke) {
  const left = 256 * start - 8,
    right = 256 * end - 8
  const tip = Math.min(8, (right - left) * 0.4)
  // A few uneven tufts stay visible as the hand lifts or goes back over wet paint.
  return `M${left} 0 H${right - tip} L${right - tip * 0.28} 3.9 L${right - tip * 0.64} 4.7
    Q${right} 5 ${right} 6.4 L${right - tip * 0.23} 7.3 L${right - tip * 0.08} 8.5
    L${right - tip * 0.52} 9 L${right - tip * 0.15} 10.1 L${right - tip * 0.8} 12.1 L${right - tip * 0.51} 13.5 L${right - tip} 16
    H${left + tip * 0.4} L${left + tip * 0.8} 10.4 L${left + tip * 0.25} 9.5 L${left + tip} 7 L${left + tip * 0.4} 6.2 Z`
}

export function BrushLabel({ children }: { children: ReactNode }) {
  const id = useId()
  const label = useRef<HTMLSpanElement>(null)
  const mask = useRef<SVGPathElement>(null)
  useLayoutEffect(
    () =>
      bindBrush(label.current!, (segments) => {
        mask.current!.setAttribute('d', segments.map(brushWindow).join(' '))
      }),
    [],
  )
  return (
    <span ref={label} className="pencil-hover">
      {children}
      <svg viewBox="0 0 240 16" preserveAspectRatio="none" aria-hidden="true" className="brush-mark">
        <clipPath id={id}>
          <path ref={mask} />
        </clipPath>
        <g clipPath={'url(#' + id + ')'}>
          <path d="M1 10Q18 7 52 7.7L47 8.2C90 7.4 109 9.1 171 3.9Q209 .2 238 2.7L231 4.3L237 5.3L226 6L230 6.8Q201 6 169 8.8L172 8Q119 13 74 12.8L83 12Q34 14.8 8 11.6L18 11Z" />
          <path
            opacity=".7"
            d="M2 11.9Q17 14 47 13.9L29 15ZM76 6.6L125 5.8L86 7.8ZM99 13.2Q150 8 210 8Q168 9.9 131 12.8ZM170 3Q203 -.9 235 1.8L222 3.2Z"
          />
          <path
            opacity=".56"
            fill="none"
            stroke="currentColor"
            strokeWidth=".92"
            d="M4 8.4Q26 6.5 46 6.9M50 14Q74 12 95 14M118 5.6L156 4.9M209 7.8l30-.2"
          />
        </g>
      </svg>
    </span>
  )
}
