/** The wave is positioned within the paper, independent of temporary press transforms. */
export function bindHatch(target: HTMLElement, circle: SVGCircleElement, paint: SVGPathElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const trigger = target.querySelector<HTMLElement>(':scope > .step-open') ?? target
  const lifetime = new AbortController()
  const opts = { passive: true, signal: lifetime.signal }
  let frame = 0,
    release = 0,
    duration = 0,
    progress = 0
  let width = 0,
    height = 0,
    originX = 0.5,
    originY = 0.5
  let contact: AbortController | undefined
  let lastPointer = ''
  const disabled = () => trigger.matches(':disabled,[aria-disabled=true],[data-disabled]')

  function resize(w: number, h: number) {
    width = w
    height = h
    if (progress) draw()
  }

  function draw() {
    const x = width * originX,
      y = height * originY
    const reach = Math.hypot(Math.max(width - x, x), Math.max(height - y, y))
    circle.setAttribute('cx', String(x))
    circle.setAttribute('cy', String(y))
    circle.setAttribute('r', String((progress * (reach + 3)) / 0.86))
  }

  function clearContact() {
    contact?.abort()
    contact = undefined
    clearTimeout(release)
    release = 0
  }
  function clear() {
    clearContact()
    target.removeAttribute('data-hatching')
  }
  function cancel() {
    clear()
    cancelAnimationFrame(frame)
  }

  function start(pointer?: PointerEvent, restart = false) {
    if (!width || !height || disabled()) return
    if (restart || Number(getComputedStyle(paint).opacity) < 0.06) {
      if (pointer) {
        const bounds = target.getBoundingClientRect()
        if (!bounds.width || !bounds.height) return
        originX = Math.max(0, Math.min(1, (pointer.clientX - bounds.left) / bounds.width))
        originY = Math.max(0, Math.min(1, (pointer.clientY - bounds.top) / bounds.height))
      } else originX = originY = 0.5
      progress = 0
      draw()
    }
    cancelAnimationFrame(frame)
    const from = progress
    const begin = performance.now()
    // On a small icon the pencil crosses the paper sooner than on a whole row.
    duration = Math.min(560, 245 + Math.hypot(width, height) * 1.3)
    const reveal = (now: number) => {
      if (!target.isConnected || disabled()) {
        cancel()
        return
      }
      const t = reduced.matches ? 1 : Math.max(0, Math.min(1, (now - begin) / duration))
      progress = 1 - (1 - from) * (1 - t) ** 2
      draw()
      if (t < 1 && progress < 1) frame = requestAnimationFrame(reveal)
    }
    target.setAttribute('data-hatching', '')
    if (from < 1) reveal(begin)
  }

  function hover(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return
    clearContact()
    lastPointer = 'mouse'
    start(event)
  }

  function press(event: PointerEvent) {
    if (event.pointerType === 'mouse' || !event.isPrimary || event.button !== 0 || disabled()) return
    cancel()
    lastPointer = event.pointerType
    const started = performance.now()
    start(event, true)
    contact = new AbortController()
    const options = { signal: contact.signal, passive: true, capture: true }
    function outside(pointer: PointerEvent) {
      if (Math.hypot(pointer.clientX - event.clientX, pointer.clientY - event.clientY) > 12) return true
      const bounds = trigger.getBoundingClientRect()
      return (
        pointer.clientX < bounds.left ||
        pointer.clientX > bounds.right ||
        pointer.clientY < bounds.top ||
        pointer.clientY > bounds.bottom
      )
    }
    document.addEventListener(
      'pointermove',
      (pointer) => {
        if (pointer.pointerId === event.pointerId && outside(pointer)) cancel()
      },
      options,
    )
    document.addEventListener(
      'pointercancel',
      (pointer) => {
        if (pointer.pointerId === event.pointerId) cancel()
      },
      options,
    )
    document.addEventListener(
      'pointerup',
      (pointer) => {
        if (pointer.pointerId !== event.pointerId) return
        if (outside(pointer) || disabled()) {
          cancel()
          return
        }
        clearContact()
        const tail = reduced.matches ? 160 : Math.max(120, duration + 120 - (performance.now() - started))
        release = window.setTimeout(clear, tail)
      },
      options,
    )
    document.addEventListener('scroll', cancel, options)
    window.addEventListener('blur', cancel, options)
  }

  trigger.addEventListener('pointerenter', hover, opts)
  trigger.addEventListener(
    'pointermove',
    (event) => {
      if (lastPointer === 'touch' || lastPointer === 'pen') hover(event)
    },
    opts,
  )
  trigger.addEventListener(
    'pointerleave',
    (event) => {
      if (event.pointerType === 'mouse' && !trigger.matches(':focus-visible')) clear()
    },
    opts,
  )
  trigger.addEventListener('pointerdown', press, opts)
  trigger.addEventListener(
    'focus',
    () => {
      if (!contact && !release && trigger.matches(':focus-visible')) start()
    },
    opts,
  )
  trigger.addEventListener('blur', clear, opts)
  return {
    resize,
    destroy() {
      lifetime.abort()
      cancel()
    },
  }
}
