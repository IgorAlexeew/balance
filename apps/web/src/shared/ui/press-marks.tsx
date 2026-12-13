import { useEffect, useRef } from 'react'

// The narrow viewBox keeps the pen tip round even as the dash is drawn and erased.
const lines = [
  ['M2.5 18Q8 14 14.5 6', 'M3 29Q9 30 16 28', 'M2.5 40Q8.5 44 15 51'],
  ['M2.5 17Q8 12 15 6', 'M3 28Q10 27 16 25', 'M2.5 39Q9 43 14.5 50'],
]

const pressable =
  '.task-cover, .step-card, .timer-actions button, .timer-add, .step-open, .add-step, .book-return, .book-icon, .quick-task, .pocket-trigger, [data-pen-button]:not([data-size^=icon],[data-variant=ghost],[data-variant=link]), [data-slot=tabs-trigger]'

/** One prototype for the whole notebook, including controls rendered through portals. */
export function PressMarks() {
  const sample = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    function press(event: MouseEvent) {
      if (
        event.type === 'click' ? event.detail !== 0 : event.button !== 0 || !(event as PointerEvent).isPrimary
      )
        return
      if (reduced.matches || !(event.target instanceof Element)) return
      const control = event.target.closest(pressable)
      if (!control || control.matches(':disabled,[aria-disabled=true],[data-disabled]')) return
      const surface = control.closest('.step-row') ?? control
      const previous = surface.querySelector<HTMLElement>(':scope > .ink-rays:not([data-fading])')
      if (previous) {
        previous.dataset.fading = ''
        const fade = previous.animate([{ opacity: getComputedStyle(previous).opacity }, { opacity: 0 }], {
          duration: 100,
          easing: 'ease-out',
          fill: 'forwards',
        })
        fade.onfinish = () => previous.remove()
      }
      const mark = sample.current!.cloneNode(true) as HTMLSpanElement
      surface.append(mark)
      const animation = mark.getAnimations()[0]
      if (!animation) {
        mark.remove()
        return
      }
      const remove = () => mark.remove()
      animation.finished.then(remove, remove)
    }
    const events = new AbortController()
    const options = { signal: events.signal, passive: true, capture: true }
    document.addEventListener('pointerdown', press, options)
    document.addEventListener('click', press, options)
    return () => events.abort()
  }, [])
  return (
    <div hidden>
      <span className="ink-rays" ref={sample} aria-hidden="true">
        {lines.map((paths, i) => (
          <svg key={i} viewBox="0 0 18 58" preserveAspectRatio="none">
            <g transform={i ? undefined : 'translate(18 0) scale(-1 1)'}>
              {paths.map((path) => (
                <path key={path} d={path} pathLength="1" />
              ))}
            </g>
          </svg>
        ))}
      </span>
    </div>
  )
}
