import { animateUnlessReduced, pageMotion } from '@/shared/lib/motion'

const rows = '[data-slot="select-viewport"], .notes-list'
let exit: Animation | null = null

// A year picker or a long list of notifications only needs the rows currently
// visible through its window. Preserve the partly visible first and last rows.
function copyInk(source: Element, bounds: DOMRect): Element {
  if (!source.matches(rows) && !source.querySelector(rows)) return source.cloneNode(true) as Element
  const copy = source.cloneNode(false) as HTMLElement
  const list = source.matches(rows)
  const box = source.getBoundingClientRect()
  if (list) {
    Object.assign(copy.style, {
      position: 'relative',
      overflow: 'clip',
      height: box.height + 'px',
      flex: 'none',
      maskImage: getComputedStyle(source).maskImage,
    })
  }
  for (const item of source.children) {
    if (!list) {
      copy.append(copyInk(item, bounds))
      continue
    }
    const rect = item.getBoundingClientRect()
    if (rect.bottom <= bounds.top || rect.top >= bounds.bottom || !rect.height) continue
    const row = item.cloneNode(true) as HTMLElement
    Object.assign(row.style, {
      position: 'absolute',
      left: rect.x - box.x + 'px',
      top: rect.y - box.y + 'px',
      margin: '0',
      width: rect.width + 'px',
      height: rect.height + 'px',
    })
    copy.append(row)
  }
  return copy
}

// Keeping a Radix menu mounted for an exit animation also keeps its focus
// scope and pointer lock. Release both immediately and erase only the ink.
export function attachMenuExit(menu: HTMLDivElement | null) {
  if (!menu) return
  exit?.cancel()
  return () => {
    if (!menu.isConnected || !pageMotion.matches) return
    const bounds = menu.getBoundingClientRect()
    if (!bounds.width || bounds.bottom < 0) return
    const style = getComputedStyle(menu)
    const start = style.maskPosition
    const end = style.getPropertyValue('--menu-hidden')
    const easing = style.getPropertyValue('--menu-erase').trim() || 'cubic-bezier(.36,.1,.76,.59)'
    if (!end || start === end) return
    const scroll = menu.querySelector('.popover-scroll')?.scrollTop ?? 0
    const copy = copyInk(menu, bounds) as HTMLDivElement
    const edge = menu.querySelector(':scope > .paper-surface .paper-face')
    const ink = copy.querySelector<SVGPathElement>(':scope > .paper-surface .paper-face')
    if (edge && ink) ink.style.strokeDashoffset = getComputedStyle(edge).strokeDashoffset
    copy.inert = true
    copy.setAttribute('aria-hidden', 'true')
    copy.dataset.menuExit = ''
    copy.dataset.state = 'closed'
    Object.assign(copy.style, {
      position: 'fixed',
      left: bounds.left + 'px',
      top: bounds.top + 'px',
      width: bounds.width + 'px',
      height: bounds.height + 'px',
      maxHeight: 'none',
      minWidth: '0',
      margin: '0',
      translate: 'none',
      transform: 'none',
    })
    // The copy goes on the page only after the original is gone. Keep SVG
    // references intact so the moving edge, pen marks and icons stay clipped.
    for (const element of [copy, ...copy.querySelectorAll('[id],[role],[name],[autofocus]')]) {
      if (element instanceof SVGElement) continue
      for (const key of ['id', 'role', 'name', 'autofocus']) element.removeAttribute(key)
    }
    // A ref can also be detached and reattached in one React commit.
    queueMicrotask(() => {
      if (menu.isConnected || document.hidden) return
      exit?.cancel()
      document.body.append(copy)
      if (scroll) copy.querySelector('.popover-scroll')?.scrollTo(0, scroll)
      const animation = animateUnlessReduced(
        copy,
        { maskPosition: [start, end] },
        {
          duration: 145,
          easing,
        },
      )
      if (!animation) return copy.remove()
      exit = animation
      const clear = () => {
        copy.remove()
        window.removeEventListener('pagehide', clear)
        document.removeEventListener('visibilitychange', clear)
        if (exit === animation) exit = null
      }
      window.addEventListener('pagehide', clear)
      document.addEventListener('visibilitychange', clear)
      animation.finished.then(clear, clear)
    })
  }
}
