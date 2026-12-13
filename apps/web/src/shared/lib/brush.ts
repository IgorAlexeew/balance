export type Stroke = [start: number, end: number]

/** Keep the visible fragments when the pointer turns around. Both edges move to the right. */
export function brushFrame(previous: Stroke[], drawing: boolean, fraction: number): Stroke[] {
  const t = 1 - (1 - Math.min(1, Math.max(0, fraction))) ** 3
  if (!drawing) {
    const front = (previous.at(-1)?.[1] ?? 0) * t
    return previous.filter(([, end]) => end > front).map(([start, end]) => [Math.max(start, front), end])
  }
  let end = previous[0]?.[0] === 0 ? previous[0][1] : 0
  end += (1 - end) * t
  for (const [left, right] of previous) {
    if (left > end) break
    end = Math.max(end, right)
  }
  const moving: Stroke[] = end > 0 ? [[0, end]] : []
  return moving.concat(previous.filter(([left]) => left > end))
}

/** SVG alternates paint and gaps. End with a gap longer than the path, so the pattern never repeats. */
export function brushDashes(segments: Stroke[]) {
  const dashes = [0]
  let at = 0
  for (const [start, end] of segments) {
    dashes.push(start - at, end - start)
    at = end
  }
  return [...dashes, 2].join(' ')
}

/** Both straight and circular strokes keep their wet edges through interrupted gestures. */
export function bindBrush(label: Element, render: (segments: Stroke[]) => void) {
  const control = label.closest<HTMLElement>('a,button,summary')
  if (!control) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController()
  const opts = { signal: events.signal }
  let frame = 0
  let segments: Stroke[] = []
  let hovered = false
  let visible = false
  function update() {
    const draw =
      !control?.matches(':disabled,[aria-disabled=true]') &&
      (hovered ||
        !!control?.matches(
          ':focus-visible,[aria-current=page],[aria-selected=true],[aria-expanded=true],details[open] > summary',
        ))
    if (visible === draw) return
    visible = draw
    cancelAnimationFrame(frame)
    const start = performance.now()
    const before = segments
    const duration = draw ? 380 : 230
    function paint(now: number) {
      const fraction = reduced.matches ? 1 : (now - start) / duration
      segments = brushFrame(before, draw, fraction)
      render(segments)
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
  current.observe(control, {
    attributes: true,
    attributeFilter: ['aria-current', 'aria-selected', 'aria-expanded', 'disabled', 'aria-disabled'],
  })
  if (control.matches('summary') && control.parentElement)
    current.observe(control.parentElement, { attributes: true, attributeFilter: ['open'] })
  update()
  return () => {
    current.disconnect()
    events.abort()
    cancelAnimationFrame(frame)
  }
}
