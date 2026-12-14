import type { ComponentPropsWithoutRef } from 'react'

/** The browser may deliver toggle after the next keydown. Follow the open
 * attribute in the same event loop turn so Tab sees only the current fields. */
function watchDisclosure(panel: HTMLDetailsElement | null) {
  if (!panel) return
  const syncFields = () => {
    for (const body of panel.querySelectorAll<HTMLElement>(':scope > :not(summary)')) {
      body.inert = !panel.open
    }
  }
  syncFields()
  const observer = new MutationObserver(syncFields)
  observer.observe(panel, { attributeFilter: ['open'], childList: true })
  return () => observer.disconnect()
}

export function Disclosure(props: ComponentPropsWithoutRef<'details'>) {
  return <details {...props} ref={watchDisclosure} />
}
