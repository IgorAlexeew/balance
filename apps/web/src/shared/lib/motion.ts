const webkit = CSS.supports('(-webkit-nbsp-mode: space)')

// Refiltering each closed cover during a page turn is costly on a dense
// WebKit display. Use the same full-resolution prints as the task index.
export const printTaskWashes = webkit

// WebKit can lose the page when returning to a scrolled list. Gecko redraws
// both snapshots on every frame of a full-screen wipe. In those engines
// uncover the live page with one moving layer instead.
export const capturePages =
  typeof document.startViewTransition === 'function' && !webkit && !CSS.supports('(-moz-appearance: none)')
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
