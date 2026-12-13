// Unlike CSS, an animation started by Element.animate keeps running after
// the system motion preference changes. Cancelling restores the final layout.
export function animateUnlessReduced(
  element: Element,
  frames: PropertyIndexedKeyframes,
  timing: KeyframeAnimationOptions,
) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  if (reduced.matches) return null
  const animation = element.animate(frames, timing)
  const cancel = () => animation.cancel()
  const clear = () => reduced.removeEventListener('change', cancel)
  reduced.addEventListener('change', cancel)
  animation.finished.then(clear, clear)
  return animation
}
