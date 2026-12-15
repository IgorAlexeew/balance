const webkit = CSS.supports('(-webkit-nbsp-mode: space)')
const blink = !webkit && !CSS.supports('(-moz-appearance: none)')

// Blink stalls on the first radial SVG mask in a fresh renderer. WebKit and
// Gecko are faster with the native gradient, especially on large controls.
export const printHatch = blink

// WebKit can lose the page when returning to a scrolled list. Gecko redraws
// both snapshots on every frame of a full-screen wipe. In those engines
// uncover the live page with one moving layer instead.
export const capturePages = typeof document.startViewTransition === 'function' && blink
export const pageMotion = matchMedia('(prefers-reduced-motion: no-preference)')
export const captureMotion = capturePages ? pageMotion : matchMedia('not all')

// Unlike CSS, an animation started by Element.animate keeps running after
// the system motion preference changes. Cancelling restores the final layout.
export function animateUnlessReduced(
  element: Element,
  frames: PropertyIndexedKeyframes,
  timing: KeyframeAnimationOptions,
) {
  if (!pageMotion.matches) return null
  const animation = element.animate(frames, timing)
  const cancel = () => animation.cancel()
  const clear = () => pageMotion.removeEventListener('change', cancel)
  pageMotion.addEventListener('change', cancel)
  animation.finished.then(clear, clear)
  return animation
}

/** Pause only the decorative ink. Returning to a week or reading it
 * with the keyboard must never reset a mark that has been drawn. */
export function drawOnView(sheet: Element | null) {
  if (!sheet || !pageMotion.matches || typeof IntersectionObserver === 'undefined') return
  sheet.setAttribute('data-awaiting-ink', '')
  let pending: number | undefined
  const reveal = () => {
    window.clearTimeout(pending)
    sheet.removeAttribute('data-awaiting-ink')
    observer.disconnect()
    pageMotion.removeEventListener('change', reveal)
  }
  const observer = new IntersectionObserver(
    (entries) => {
      // The task list can push a sheet back down as the page loads.
      // Let a quick pass leave the pencil ready for the return trip.
      window.clearTimeout(pending)
      if (entries.at(-1)?.isIntersecting) {
        pending = window.setTimeout(() => {
          const { top, bottom } = sheet.getBoundingClientRect()
          if (top < window.innerHeight && bottom > 0) reveal()
        }, 68)
      }
    },
    { rootMargin: '0px 0px -5px' },
  )
  observer.observe(sheet)
  pageMotion.addEventListener('change', reveal)
  return reveal
}
