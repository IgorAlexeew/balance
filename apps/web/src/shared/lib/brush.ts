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

// A zero-length leading dash leaves a dot behind with round caps.
// Start instead in the gap after an invisible stroke outside the drawing.
export const brushOffset = 2
/** Draw only the portion of the moving brush belonging to this path. */
export function brushDashes(segments: Stroke[], index = 0, count = 1) {
  const dashes = [1]
  let at = 1 - brushOffset
  // Each pen lift restarts SVG's dash pattern. Map one moving edge onto the
  // requested path, preserving any gaps left by a partial erase.
  for (const [left, right] of segments) {
    const start = Math.max(0, left * count - index)
    const end = Math.min(1, right * count - index)
    if (end <= start) continue
    dashes.push(start - at, end - start)
    at = end
  }
  return [...dashes, 3].join(' ')
}

/** Both straight and circular strokes keep their wet edges through interrupted gestures. */
export function bindBrush(
  label: Element,
  render: (segments: Stroke[]) => void,
  heldBy = ':focus-visible,[aria-expanded=true],[aria-current=page],[aria-selected=true],details[open] > summary',
) {
  const control = label.closest<HTMLElement>('a,button,summary')
  if (!control) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const events = new AbortController()
  const opts = { signal: events.signal }
  let frame = 0
  let segments: Stroke[] = []
  let tap = 0
  let hovered = false
  let visible = false
  function update() {
    const draw =
      !control?.matches(':disabled,[aria-disabled=true]') && (hovered || !!tap || !!control?.matches(heldBy))
    if (visible === draw) return
    visible = draw
    cancelAnimationFrame(frame)
    const start = performance.now()
    const before = segments
    const duration = draw ? (tap ? 196 : 380) : 230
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
  // A tap has no hover phase. Start the stroke on release so a touch that
  // becomes a scroll (pointercancel) never leaves a mark.
  control.addEventListener(
    'pointerup',
    (event) => {
      if (event.pointerType !== 'touch' || !event.isPrimary || event.button !== 0) return
      // A new selection already draws its own underline or fills the day.
      // An extra pulse would keep the previous choice marked on rapid taps.
      if (control.matches('[aria-selected],[aria-pressed=false],[aria-expanded],summary')) return
      const box = control.getBoundingClientRect()
      if (
        event.clientX < box.left ||
        event.clientX > box.right ||
        event.clientY < box.top ||
        event.clientY > box.bottom
      )
        return
      clearTimeout(tap)
      tap = window.setTimeout(
        () => {
          tap = 0
          update()
        },
        reduced.matches ? 140 : 244,
      )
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
    clearTimeout(tap)
    current.disconnect()
    events.abort()
    cancelAnimationFrame(frame)
  }
}
