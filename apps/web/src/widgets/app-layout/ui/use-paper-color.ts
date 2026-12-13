import { useState } from 'react'
export const inks = { paper: 'Базовая', pastel: 'Нежная', bright: 'Яркая' }
export type Ink = keyof typeof inks
const key = 'balance:ink:paper-v2'

export function usePaperColor() {
  const [ink, setInk] = useState<Ink>(() => {
    try {
      const saved = localStorage.getItem(key)
      if (saved && Object.hasOwn(inks, saved)) return saved as Ink
    } catch {
      /* Storage can be unavailable in private browsing. */
    }
    return 'paper'
  })
  function select(value: Ink) {
    setInk(value)
    try {
      localStorage.setItem(key, value)
    } catch {
      /* Keep the choice for this visit. */
    }
  }
  return { ink, select }
}
