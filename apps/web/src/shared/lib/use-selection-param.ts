import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigation, useSearchParams } from 'react-router'

// Holding an arrow key can exceed the browser's history write limit. Change the
// visible selection at once, but coalesce rapid selections into one URL update.
const historyInterval = 150

export function useSelectionParam(name: string, fallback: string) {
  const [params, setParams] = useSearchParams()
  const navigation = useNavigation()
  const [preview, setPreview] = useState<{ source: URLSearchParams; value: string }>()
  const lastWrite = useRef(-Infinity)
  const saved = params.get(name) ?? fallback
  const selection = preview?.source === params ? preview.value : saved

  const write = useCallback(
    (next: string) => {
      lastWrite.current = performance.now()
      const updated = new URLSearchParams(params)
      if (next === fallback) updated.delete(name)
      else updated.set(name, next)
      setParams(updated, { replace: true, preventScrollReset: true, flushSync: true })
    },
    [fallback, name, params, setParams],
  )

  useLayoutEffect(() => {
    if (selection === saved || navigation.state !== 'idle') return
    const delay = Math.max(0, lastWrite.current + historyInterval - performance.now())
    const timer = window.setTimeout(() => write(selection), delay)
    return () => window.clearTimeout(timer)
  }, [selection, saved, navigation.state, write])

  function select(next: string) {
    if (next !== saved && performance.now() - lastWrite.current >= historyInterval) {
      write(next)
    } else {
      flushSync(() => setPreview({ source: params, value: next }))
    }
  }

  return [selection, select] as const
}
