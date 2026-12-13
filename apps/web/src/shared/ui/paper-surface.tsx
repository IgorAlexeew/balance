import { bindHatch } from '@/shared/lib/hatch'
import { brushFrame, type Stroke } from '@/shared/lib/brush'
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
}: {
  shape?: 'tag' | 'card' | 'slip'
  seed: string
  hover?: boolean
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
            : buildOutlinePath(w, h, radius, profile)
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
    }
  }, [shape, seed, hover])
  return (
    <svg ref={ref} className="paper-surface" aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <path className="paper-face" />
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
          <path className="paper-line" />
          <path className="paper-tab" />
        </>
      )}
    </svg>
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

function followBrush(label: HTMLElement, mask: SVGPathElement) {
  const control = label.closest('a,button,summary')
  if (!control) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController()
  const opts = { signal: events.signal }
  let frame = 0
  let segments: Stroke[] = []
  let hovered = false
  let visible = false
  function update() {
    const draw = hovered || !!control?.matches(':focus-visible,[aria-current=page]')
    if (visible === draw) return
    visible = draw
    cancelAnimationFrame(frame)
    const start = performance.now()
    const before = segments
    const duration = draw ? 380 : 230
    function paint(now: number) {
      const fraction = reduced.matches ? 1 : (now - start) / duration
      segments = brushFrame(before, draw, fraction)
      mask.setAttribute('d', segments.map(brushWindow).join(' '))
      if (fraction < 1) frame = requestAnimationFrame(paint)
    }
    paint(start)
  }
  control.addEventListener(
    'pointerenter',
    (event) => {
      if ((event as PointerEvent).pointerType === 'touch') return
      hovered = true
      update()
    },
    opts,
  )
  control.addEventListener(
    'pointerleave',
    () => {
      hovered = false
      update()
    },
    opts,
  )
  control.addEventListener('focus', update, opts)
  control.addEventListener('blur', update, opts)
  const current = new MutationObserver(update)
  current.observe(control, { attributes: true, attributeFilter: ['aria-current'] })
  update()
  return () => {
    current.disconnect()
    events.abort()
    cancelAnimationFrame(frame)
  }
}

export function BrushLabel({ children }: { children: ReactNode }) {
  const id = useId()
  const label = useRef<HTMLSpanElement>(null)
  const mask = useRef<SVGPathElement>(null)
  useLayoutEffect(() => followBrush(label.current!, mask.current!), [])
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
