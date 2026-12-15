import { useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { routes } from '@/shared/config'

/** In the first drawing the space above the title belongs to the portrait.
 * When reading further down, reveal the index only on a deliberate return. */
export function useReadingBar(compact: boolean) {
  const { pathname } = useLocation()
  const header = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  useLayoutEffect(() => {
    const bar = header.current!
    const links = bar.querySelector('nav')!
    const cover = compact && pathname === routes.dashboard
    const threshold = cover ? 68 : 30
    let anchor = 0

    function readPosition() {
      const y = Math.max(0, window.scrollY)
      if (y > threshold && anchor > threshold && Math.abs(y - anchor) < 8) return
      const hidden = cover && y <= threshold
      const tucked = y > (cover ? threshold : 100) && y > anchor
      bar.toggleAttribute('data-tucked', tucked)
      bar.toggleAttribute('data-raised', y > threshold)
      if (hidden && links.contains(document.activeElement)) {
        bar.querySelector<HTMLButtonElement>('.pocket-trigger')?.focus({ preventScroll: true })
      }
      links.inert = hidden
      anchor = y
    }
    readPosition()
    window.addEventListener('scroll', readPosition, { passive: true })
    return () => window.removeEventListener('scroll', readPosition)
  }, [compact, pathname])
  return header
}
