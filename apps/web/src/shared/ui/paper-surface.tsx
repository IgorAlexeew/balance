import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import {
  buildOutlinePath,
  buildPaperTagPath,
  buildTaskCardPath,
  createOutlineProfile,
  tabPaint,
  taskCardTabGeometry,
} from '@/shared/lib/paper-geometry'

/** One local mask per control. Leaving fades only the paint, not the paper or its label. */
function bindHatch(target: HTMLElement, circle: SVGCircleElement, paint: SVGPathElement) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const lifetime = new AbortController()
  const opts = { passive: true, signal: lifetime.signal }
  let frame = 0,
    release = 0,
    progress = 0,
    reach = 0
  let touch: { id: number; x: number; y: number; started: number } | undefined
  const clear = () => {
    clearTimeout(release)
    touch = undefined
    target.removeAttribute('data-hatching')
  }
  const start = (x: number, y: number, restart = false) => {
    if (target.matches(':disabled, [aria-disabled=true]')) return
    const box = target.getBoundingClientRect()
    if (!box.width || !box.height) return
    if (restart || Number(getComputedStyle(paint).opacity) < 0.06) {
      progress = 0
      const cx = Math.max(0, Math.min(box.width, x - box.left))
      const cy = Math.max(0, Math.min(box.height, y - box.top))
      circle.setAttribute('cx', String(cx))
      circle.setAttribute('cy', String(cy))
      reach = (Math.hypot(Math.max(box.width - cx, cx), Math.max(box.height - cy, cy)) + 3) / 0.86
      circle.setAttribute('r', '0')
    }
    cancelAnimationFrame(frame)
    const from = progress
    const begin = performance.now()
    const draw = (now: number) => {
      const t = reduced.matches ? 1 : Math.max(0, Math.min(1, (now - begin) / 560))
      progress = 1 - (1 - from) * (1 - t) ** 2
      circle.setAttribute('r', String(reach * progress))
      if (t < 1 && progress < 1) frame = requestAnimationFrame(draw)
    }
    draw(begin)
    target.setAttribute('data-hatching', '')
  }
  target.addEventListener(
    'pointerenter',
    (e) => {
      if (e.pointerType !== 'mouse') return
      clear()
      start(e.clientX, e.clientY)
    },
    opts,
  )
  target.addEventListener(
    'pointerleave',
    (e) => {
      if (e.pointerType === 'mouse' && !target.matches(':focus-visible')) clear()
    },
    opts,
  )
  target.addEventListener(
    'focus',
    () => {
      if (!target.matches(':focus-visible')) return
      const b = target.getBoundingClientRect()
      start(b.left + b.width / 2, b.top + b.height / 2)
    },
    opts,
  )
  target.addEventListener('blur', clear, opts)
  target.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'mouse' || !e.isPrimary || e.button !== 0) return
      clear()
      touch = { id: e.pointerId, x: e.clientX, y: e.clientY, started: performance.now() }
      start(e.clientX, e.clientY, true)
    },
    opts,
  )
  target.addEventListener(
    'pointermove',
    (e) => {
      if (touch?.id === e.pointerId && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) > 12) clear()
    },
    opts,
  )
  target.addEventListener('pointercancel', clear, opts)
  target.addEventListener(
    'pointerup',
    (e) => {
      if (touch?.id === e.pointerId)
        release = window.setTimeout(clear, Math.max(0, 510 - performance.now() + touch.started))
    },
    opts,
  )
  return () => {
    clear()
    lifetime.abort()
    cancelAnimationFrame(frame)
  }
}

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
    const tab = target.querySelector<HTMLElement>('.step-tab')
    const edge = svg.querySelector<SVGPathElement>('.paper-face')!
    const wave = svg.querySelector<SVGPathElement>('.paper-hatch')
    const line = svg.querySelector<SVGPathElement>('.paper-line')
    const tint = svg.querySelector<SVGPathElement>('.paper-tab')
    const update = (w: number, h: number) => {
      if (w < 3 || h < 3) return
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
      if (!geometry || !tab || !line || !tint) return
      const { bodyTop, label } = geometry
      line.setAttribute('d', buildOutlinePath(w - 9, h - bodyTop - 8, Math.max(8, radius - 4), profile))
      line.setAttribute('transform', 'translate(4.5 ' + (bodyTop + 4) + ')')
      tint.setAttribute('d', tabPaint(geometry))
      tab.style.setProperty('--tilt', label.angle + 'deg')
      tab.style.setProperty('--tab-x', label.centerX - tab.offsetLeft - tab.offsetWidth / 2 + 'px')
      tab.style.setProperty('--tab-y', label.centerY - tab.offsetTop - tab.offsetHeight / 2 + 'px')
      tab.style.setProperty('--max-size', label.maxFontSize + 'px')
    }
    const observer = new ResizeObserver(([entry]) => {
      const size = entry?.borderBoxSize?.[0]
      update(size?.inlineSize ?? target.offsetWidth, size?.blockSize ?? target.offsetHeight)
    })
    update(target.offsetWidth, target.offsetHeight)
    observer.observe(target, { box: 'border-box' })
    const cleanup = wave ? bindHatch(target, svg.querySelector('circle')!, wave) : undefined
    return () => {
      observer.disconnect()
      cleanup?.()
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

export function BrushLabel({ children }: { children: ReactNode }) {
  return (
    <span className="pencil-hover">
      {children}
      <svg viewBox="0 0 240 12" preserveAspectRatio="none" aria-hidden="true" className="brush-mark">
        <path d="M2 8 C50 6 112 7 172 3 C197 1 221 0 238 2 L236 7 C190 7 131 10 72 11 C37 12 13 12 2 10 Z" />
      </svg>
    </span>
  )
}
