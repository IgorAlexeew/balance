import { useCallback, useSyncExternalStore } from 'react'

export function useMediaQuery(query: MediaQueryList) {
  const subscribe = useCallback(
    (notify: () => void) => {
      query.addEventListener('change', notify)
      return () => query.removeEventListener('change', notify)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => query.matches)
}
