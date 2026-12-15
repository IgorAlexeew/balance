type Titled = { title: string }
type SearchableTask = Titled & { id: string; steps: readonly Titled[] }

function fold(text: string) {
  return text.toLowerCase().replaceAll('ё', 'е')
}

/** Keep the order supplied by the active filter. When only a step
 * matches, keep the first matching name to explain a closed result. */
export function findTasks<T extends SearchableTask>(source: T[], query: string) {
  const word = fold(query.trim())
  if (!word) return { tasks: source }
  const matchingSteps = new Map<string, string>()
  const matches = ({ title }: Titled) => fold(title).includes(word)
  const tasks = source.filter((task) => {
    if (matches(task)) return true
    const step = task.steps.find(matches)
    if (!step) return false
    matchingSteps.set(task.id, step.title)
    return true
  })
  return { tasks, matchingSteps }
}
