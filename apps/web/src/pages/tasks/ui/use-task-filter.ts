import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigation, useSearchParams } from 'react-router'
import { TASK_FILTERS, type TaskFilter } from '@balance/contracts'

// Holding an arrow key can exceed the browser's history write limit. Change the
// visible panel at once, but coalesce rapid selections into one URL update.
const historyInterval = 150

function readFilter(value: string | null) {
  return TASK_FILTERS.find((filter) => filter === value) ?? 'all'
}

export function useTaskFilter() {
  const [params, setParams] = useSearchParams()
  const navigation = useNavigation()
  const [preview, setPreview] = useState<{ source: URLSearchParams; value: TaskFilter }>()
  const lastWrite = useRef(-Infinity)
  const saved = readFilter(params.get('filter'))
  const filter = preview?.source === params ? preview.value : saved

  const write = useCallback(
    (next: TaskFilter) => {
      lastWrite.current = performance.now()
      setParams(next === 'all' ? {} : { filter: next }, { replace: true, flushSync: true })
    },
    [setParams],
  )

  useLayoutEffect(() => {
    if (filter === saved || navigation.state !== 'idle') return
    const delay = Math.max(0, lastWrite.current + historyInterval - performance.now())
    const timer = window.setTimeout(() => write(filter), delay)
    return () => window.clearTimeout(timer)
  }, [filter, saved, navigation.state, write])

  function select(value: string) {
    const next = readFilter(value)
    if (next !== saved && performance.now() - lastWrite.current >= historyInterval) {
      write(next)
    } else {
      flushSync(() => setPreview({ source: params, value: next }))
    }
  }

  return { filter, select }
}
