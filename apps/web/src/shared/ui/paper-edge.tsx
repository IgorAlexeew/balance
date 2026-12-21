import { useId } from 'react'
import { useMediaQuery } from '@/shared/lib/use-media-query'
import { drawOnView } from '@/shared/lib/motion'
import { PaperCorners } from './notebook'
import { inlets, edges, tints } from './paper-shapes'

const phone = matchMedia('(max-width: 910px)')
const onePage = matchMedia('(width < 880px)')
const oneCover = matchMedia('(max-width: 860px)')
const framed = matchMedia('not all')

type Ink = keyof typeof tints
type Palette = readonly [Ink, Ink]
type Paper = {
  head: keyof typeof inlets
  foot: keyof typeof edges
  colors: Palette
  width: MediaQueryList
}

// Repeat the colour of the object on the page. A different cut keeps a
// stack of papers from looking like the same pair of waves stamped in rows.
const calendar = { head: 'dawn', foot: 'hill', colors: ['sun', 'rose'], width: framed } as const
const budget = { head: 'stream', foot: 'dip', colors: ['mint', 'blue'], width: framed } as const
const pages = {
  today: { head: 'cover', foot: 'fold', colors: ['blue', 'rose'], width: phone },
  diary: { ...calendar, width: phone },
  money: { ...budget, width: phone },
  tasks: { head: 'dawn', foot: 'fold', colors: ['blue', 'peach'], width: framed },
  budget,
  calendar,
  family: { head: 'petals', foot: 'fold', colors: ['iris', 'rose'], width: framed },
  mail: { head: 'cover', foot: 'dip', colors: ['blue', 'rose'], width: framed },
  list: { head: 'dawn', foot: 'dip', colors: ['blue', 'rose'], width: onePage },
  timer: { head: 'stream', foot: 'hill', colors: ['blue', 'rose'], width: onePage },
  cover: { head: 'cover', foot: 'fold', colors: ['blue', 'rose'], width: oneCover },
  login: { head: 'petals', foot: 'hill', colors: ['peach', 'blue'], width: oneCover },
  error: { head: 'dawn', foot: 'fold', colors: ['blue', 'rose'], width: oneCover },
  lost: { head: 'stream', foot: 'hill', colors: ['blue', 'sun'], width: framed },
} as const satisfies Record<string, Paper>

export type PaperPage = keyof typeof pages

export function PaperEdges({ page }: { page: PaperPage }) {
  const sheet = pages[page]
  const flush = useMediaQuery(sheet.width)
  const [a, b] = sheet.colors
  const portrait =
    page === 'today' || page === 'list' || page === 'timer' || page === 'cover' || page === 'error'
  // On phones the two sides of the login spread share one silhouette.
  return (
    <>
      {flush && portrait ? (
        <PaperCorners timer={page === 'timer'} />
      ) : (
        !(flush && page === 'login') && (
          <PaintBand shape={inlets[sheet.head]} colors={sheet.colors} flush={flush} />
        )
      )}
      {!(flush && page === 'cover') && (
        <PaintBand shape={edges[sheet.foot]} colors={portrait ? [b, a] : sheet.colors} flush={flush} />
      )}
    </>
  )
}

export function PageBreak({
  page,
  alternate = false,
}: {
  page: 'calendar' | 'budget' | 'family'
  alternate?: boolean
}) {
  const sheet = pages[page]
  const [a, b] = sheet.colors
  return (
    <div className="page-break" aria-hidden="true">
      <PaintBand shape={edges[alternate ? 'dip' : sheet.foot]} colors={sheet.colors} />
      <PaintBand shape={inlets[alternate ? 'stream' : sheet.head]} colors={[b, a]} />
    </div>
  )
}

type Band = (typeof inlets)[keyof typeof inlets] | (typeof edges)[keyof typeof edges]

/** Draw the seam over stationary paper. Both the wash and the desk
 * underneath it follow the same Bézier curve, even at fractional zoom. */
function PaintBand({ shape, colors, flush = false }: { shape: Band; colors: Palette; flush?: boolean }) {
  const id = useId()
  const top = 'hatch' in shape
  const rim = flush ? shape.rim : shape.arc
  const line = flush && 'line' in shape ? shape.line : rim
  const [left, right] = [tints[colors[0]], tints[colors[1]]]
  return (
    <svg
      ref={drawOnView}
      className={top ? 'page-cap' : 'page-edge'}
      viewBox={top ? '0 0 640 80' : '0 0 640 74'}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <clipPath id={id}>
        <path d={rim + (top ? 'V82H0Z' : 'V-3H0Z')} />
      </clipPath>
      <g clipPath={'url(#' + id + ')'}>
        <rect width="640" height="80" fill="var(--background)" />
        <g className="edge-wash">
          <path d={shape.left} fill={left[0]} />
          <path d={shape.bristle} fill={left[1]} />
          <path d={shape.right} fill={right[0]} />
          <path d={shape.sweep} fill={right[1]} />
        </g>
      </g>
      <g fill="none" className="edge-line" strokeLinecap="round">
        <path pathLength="1" d={line} stroke="#abd3e3" strokeWidth="1.45" />
        <path pathLength="1" d={shape.start} stroke={left[2]} strokeWidth="2" />
        <path pathLength="1" d={shape.end} stroke={right[2]} strokeWidth="1.7" />
        {top && shape.hatch && <path pathLength="1" d={shape.hatch} stroke={left[2]} strokeWidth="2.5" />}
      </g>
    </svg>
  )
}
