import { useLayoutEffect, useRef } from 'react'
import { brushDashes, brushFrame, brushOffset, type Stroke } from '@/shared/lib/brush'
import { pageMotion } from '@/shared/lib/motion'

/** One controlled SVG path. Unlike a hover trace, its mark follows a choice
 * that may come from another control, such as a graph's legend. */
export function usePenStroke(visible: boolean) {
  const ref = useRef<SVGPathElement>(null)
  const wet = useRef<Stroke[]>(visible ? [[0, 1]] : [])
  useLayoutEffect(() => {
    const path = ref.current!
    const before = wet.current
    const start = performance.now()
    const duration = visible ? 240 : 170
    let frame = 0

    function draw(now: number) {
      const t = pageMotion.matches ? (now - start) / duration : 1
      wet.current = brushFrame(before, visible, t)
      path.setAttribute('stroke-dasharray', brushDashes(wet.current))
      if (t < 1) frame = requestAnimationFrame(draw)
    }

    // Render an existing mark intact on mount. A reversal starts from the
    // incomplete stroke and its remaining tail, even after several clicks.
    const settled = visible
      ? before.length === 1 && before[0]?.[0] === 0 && before[0][1] === 1
      : !before.length
    draw(settled ? start + duration : start)
    return () => cancelAnimationFrame(frame)
  }, [visible])
  return { ref, pathLength: 1, strokeDashoffset: brushOffset }
}
