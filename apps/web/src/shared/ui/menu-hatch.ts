import type { PointerEvent } from 'react'

/** One listener for a whole list, including the 201 year options. Moving
 * between a row's icon and text must not restart the grain. */
export function aimMenuHatch(event: PointerEvent<HTMLElement>) {
  if (!(event.target instanceof Element)) return
  const row = event.target.closest<HTMLElement>('[data-menu-option],[data-slot="select-item"]')
  if (!row || row.hasAttribute('data-disabled')) return
  if (event.relatedTarget instanceof Node && row.contains(event.relatedTarget)) return
  // On a quick return, keep the visible pencil marks where they began.
  // Moving the centre while the radius is non-zero teleports the painted area.
  if (Number(getComputedStyle(row, '::after').opacity) > 0.01) return
  const box = row.getBoundingClientRect()
  row.style.setProperty('--ink-origin', `${event.clientX - box.left}px ${event.clientY - box.top}px`)
}
