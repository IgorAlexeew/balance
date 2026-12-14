import { TASK_FILTERS } from '@balance/contracts'
import { useSelectionParam } from '@/shared/lib/use-selection-param'

function readFilter(value: string) {
  return TASK_FILTERS.find((filter) => filter === value) ?? 'all'
}

export function useTaskFilter() {
  const [value, select] = useSelectionParam('filter', 'all')
  return { filter: readFilter(value), select: (next: string) => select(readFilter(next)) }
}
