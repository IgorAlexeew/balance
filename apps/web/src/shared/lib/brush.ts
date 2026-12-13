export type Stroke = [start: number, end: number]

/** Keep the visible fragments when the pointer turns around. Both edges move to the right. */
export function brushFrame(previous: Stroke[], drawing: boolean, fraction: number): Stroke[] {
  const t = 1 - (1 - Math.min(1, Math.max(0, fraction))) ** 3
  if (!drawing) {
    const front = (previous.at(-1)?.[1] ?? 0) * t
    return previous.filter(([, end]) => end > front).map(([start, end]) => [Math.max(start, front), end])
  }
  let end = previous[0]?.[0] === 0 ? previous[0][1] : 0
  end += (1 - end) * t
  for (const [left, right] of previous) {
    if (left > end) break
    end = Math.max(end, right)
  }
  const moving: Stroke[] = end > 0 ? [[0, end]] : []
  return moving.concat(previous.filter(([left]) => left > end))
}
