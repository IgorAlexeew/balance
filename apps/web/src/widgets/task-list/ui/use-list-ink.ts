import { type RefObject, useLayoutEffect, useRef } from 'react'
import { animateUnlessReduced, pageMotion } from '@/shared/lib/motion'

// A completed task can move to the far end of the list. Keep the current
// checkbox if visible. Otherwise the next key should act on the visible page.
function keepTaskFocus(list: HTMLElement, before: readonly { id: string }[]) {
  const box = list.querySelector<HTMLElement>('[role="checkbox"]:focus')
  if (!box) return
  const row = box.closest<HTMLElement>('[data-task-id]')
  if (!row) return
  const slot = before.findIndex((item) => item.id === row.dataset.taskId)
  const next = list.children[slot]
  if (!next || next === row) return
  const rect = box.getBoundingClientRect()
  if (rect.top >= 0 && rect.bottom <= innerHeight) return
  const target = next.querySelector<HTMLElement>('.task-cover')
  if (!target) return
  target.focus({ preventScroll: true })
  if (target.matches(':focus-visible')) target.scrollIntoView({ block: 'nearest', behavior: 'instant' })
}

/** Re-ink only the rows that changed place. Never slide one caption through another. */
export function useListInk<T extends HTMLElement>(items: readonly { id: string }[]) {
  const ref = useRef<T>(null)
  const before = useRef(items)
  const height = useRef(0)
  const resizing = useRef<Animation | null>(null)

  useLayoutEffect(() => {
    const list = ref.current!
    const observer = new ResizeObserver(() => {
      height.current = list.offsetHeight
    })
    observer.observe(list)
    const revealFocus = () => {
      if (document.activeElement?.matches(':focus-visible')) resizing.current?.cancel()
    }
    list.addEventListener('focusin', revealFocus)
    return () => {
      observer.disconnect()
      list.removeEventListener('focusin', revealFocus)
    }
  }, [])

  useLayoutEffect(() => {
    const previous = before.current
    before.current = items
    const list = ref.current!
    if (previous === items || list.closest('[inert], [aria-hidden=true]')) return
    const first = items.findIndex((item, i) => item.id !== previous[i]?.id)
    const resized = previous.length !== items.length
    if ((!resized && first < 0) || !list.getClientRects().length) return

    if (resized && height.current) {
      resizing.current?.cancel()
      const from = height.current
      const to = list.offsetHeight
      // Uncover appended rows at their real size. Preserve the space below a
      // removed row only for the short time needed to close the gap.
      const bounds =
        to > from
          ? { maxHeight: [from + 'px', to + 'px'], overflow: ['clip', 'clip'] }
          : { marginBottom: [Math.min(from - to, innerHeight) + 'px', '0px'] }
      resizing.current = animateUnlessReduced(list, bounds, {
        duration: 246,
        easing: 'cubic-bezier(.21,.6,.31,1)',
      })
    }
    if (first < 0) return
    keepTaskFocus(list, previous)
    const mask = 'linear-gradient(104deg,#000 43%,#0007 51%,#0008 53%,#0003 55%)'
    for (let i = first; i < items.length; i++) {
      const row = list.children[i]
      if (!row || items[i]?.id === previous[i]?.id) continue
      const box = row.getBoundingClientRect()
      if (box.top > innerHeight) break
      if (box.bottom < 0) continue
      animateUnlessReduced(
        row,
        {
          maskImage: [mask, mask],
          maskSize: ['258% 100%', '258% 100%'],
          maskPosition: ['100% 0', '0 0'],
        },
        { duration: 245, easing: 'cubic-bezier(.14,.58,.29,1)' },
      )
    }
  }, [items])

  return ref
}

// The unpainted area grows from the real tick. Keep the old paper and
// lettering on the far side of the moving edge until the ink reaches it.
const rim = Array.from({ length: 97 }, (_, index) => {
  const phase = ((index % 96) * Math.PI) / 48
  const spread = 1 + 0.038 * Math.sin(phase * 5) + 0.019 * Math.cos(phase * 13) + 0.014 * Math.sin(phase * 39)
  return [spread * Math.cos(phase), spread * Math.sin(phase)] as const
})

function inkEdge(x: number, y: number, radius: number) {
  const edge = rim
    .map(([u, v]) => `${(x + u * radius).toFixed(2)}px ${(y + v * radius).toFixed(2)}px`)
    .join(',')
  return `polygon(evenodd, 0 0,100% 0,100% 100%,0 100%,0 0,${edge})`
}

export function useCompletionInk(article: RefObject<HTMLElement | null>, tone: string, open: boolean) {
  const last = useRef(tone)
  useLayoutEffect(() => {
    const previous = last.current
    last.current = tone
    if ((previous === 'done') === (tone === 'done')) return
    const task = article.current!
    if (!open || !pageMotion.matches || task.closest('[inert]') || task.querySelector('.step-editor')) return
    const tick = task.querySelector('[role="checkbox"]')
    if (!tick) return
    const box = task.getBoundingClientRect()
    if (box.bottom <= 0 || box.top >= innerHeight) return
    const mark = tick.getBoundingClientRect()
    const x = mark.left + mark.width / 2 - box.left
    const y = mark.top + mark.height / 2 - box.top
    const radius = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y))
    const layer = document.createElement('div')
    layer.className = 'completion-ink'
    layer.dataset.tone = previous
    layer.inert = true
    layer.setAttribute('aria-hidden', 'true')
    layer.append(
      task.querySelector('.group-paint')!.cloneNode(true),
      task.querySelector('.nb-inside')!.cloneNode(true),
    )
    // Reserve the checkbox space without covering the real focus ring.
    layer.querySelector('[role="checkbox"]')!.replaceWith(document.createElement('i'))
    layer.querySelectorAll('input,mask,.brush-mark,.paper-hatch,.ink-rays').forEach((el) => el.remove())
    layer.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'))
    task.append(layer)
    const wipe = animateUnlessReduced(
      layer,
      { clipPath: [inkEdge(x, y, 20), inkEdge(x, y, radius * 1.1)] },
      { duration: 300, easing: 'cubic-bezier(.24,.23,.32,.94)', fill: 'forwards' },
    )
    if (!wipe) return layer.remove()
    const erase = () => {
      layer.remove()
      task.removeEventListener('focusin', erase)
      task.removeEventListener('pointerdown', erase)
      window.removeEventListener('resize', erase)
    }
    task.addEventListener('focusin', erase)
    task.addEventListener('pointerdown', erase)
    window.addEventListener('resize', erase)
    wipe.finished.then(erase, erase)
    return () => {
      wipe.cancel()
      erase()
    }
  }, [article, tone, open])
}
