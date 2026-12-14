import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import { capturePages, pageMotion } from '@/shared/lib/motion'

const spread = matchMedia('(min-width:880px)')

/** A return from the timer uncovers the list from below. A different step
 * on the facing page keeps the whole spread still. */
export function PageTurn() {
  const { pathname, search } = useLocation()
  const navigation = useNavigationType()
  const previous = useRef<{ page: string; depth: number } | null>(null)
  const live = useRef<HTMLDivElement>(null)
  const size = useRef({ width: innerWidth, height: innerHeight })
  const params = new URLSearchParams(search)
  const task = params.get('task')
  const step = task && !spread.matches ? params.get('step') : null
  const page = [pathname, task, step].join('/')
  const depth = step ? 3 : task ? 2 : pathname === '/' ? 0 : 1

  // Paint the incoming page under the wash before advancing the tip.
  // Expensive first paints must not consume the first half of the stroke.
  useLayoutEffect(() => {
    const layer = live.current
    if (!layer || !pageMotion.matches) return
    const notebook = layer.parentElement!
    layer.dataset.brush = 'ready'
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        layer.dataset.brush = 'drawing'
      })
    })
    const clear = () => {
      cancelAnimationFrame(frame)
      delete layer.dataset.brush
      pageMotion.removeEventListener('change', clear)
      notebook.removeEventListener('animationend', finish)
    }
    function finish(event: AnimationEvent) {
      if (event.target === layer || event.animationName === 'brush-across-word') clear()
    }
    pageMotion.addEventListener('change', clear)
    notebook.addEventListener('animationend', finish)
    return clear
  }, [page])

  useLayoutEffect(() => {
    const from = previous.current
    const returning = from !== null && (from.depth > depth || (navigation === 'POP' && from.depth === depth))
    previous.current = { page, depth }
    if (!capturePages) {
      // Changing a filter or a date mid-stroke must not reverse the moving tip.
      if (from?.page !== page) {
        live.current?.toggleAttribute('data-return', returning)
        live.current?.toggleAttribute('data-arrival', from?.depth === 1 && depth === 0)
      }
      return
    }

    // The router awaits finished, while ready rejects if the viewport changes
    // between captures. Discard a mismatched picture before it can block painting.
    const resize = () => {
      const { activeViewTransition: turn } = document as Document & {
        activeViewTransition?: ViewTransition | null
      }
      const changed = size.current.width !== innerWidth || size.current.height !== innerHeight
      size.current = { width: innerWidth, height: innerHeight }
      if (!turn) return
      void turn.ready.catch((error: unknown) => {
        if (
          error instanceof DOMException &&
          (error.name === 'AbortError' ||
            (error.name === 'InvalidStateError' && /viewport size/i.test(error.message)))
        )
          return
        throw error
      })
      if (changed) turn.skipTransition()
      else if (returning) turn.types?.add('return')
    }
    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [depth, page, navigation])

  if (capturePages) return null
  return <div key={page} ref={live} className="live-turn" aria-hidden="true" />
}
