import { useId } from 'react'

/** Ink linework, a folded note and a lacquered clasp in the notebook palette. */
export function Pocket() {
  const key = useId()
  const paint = (name: string) => 'url(#' + key + name + ')'
  return (
    <svg className="pocket-art" viewBox="0 0 170 150" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={key + 'body'} x2=".24" y2="1">
          <stop stopColor="#52bce7" />
          <stop offset=".44" stopColor="#1c86b8" />
          <stop offset="1" stopColor="#0b537e" />
        </linearGradient>
        <linearGradient id={key + 'note'} x2=".8" y2=".6">
          <stop stopColor="#e9fff0" />
          <stop offset="1" stopColor="#6ed4a8" />
        </linearGradient>
        <linearGradient id={key + 'tab'} x2=".2" y2="1">
          <stop stopColor="#ffdcdf" />
          <stop offset=".34" stopColor="#ff92ad" />
          <stop offset="1" stopColor="#ed607f" />
        </linearGradient>
        <radialGradient id={key + 'shadow'}>
          <stop stopColor="#164666" stopOpacity=".4" />
          <stop offset="1" stopColor="#367691" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="92" cy="134" rx="66" ry="10" fill={paint('shadow')} />
      <g
        transform="rotate(-9 92 77)"
        stroke="#123f57"
        strokeWidth="2.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path fill="#19668d" d="M29 52Q28 39 44 38L124 37Q140 37 139 51L141 107 37 111Z" />
        <path fill="#113c53" d="M35 51Q35 45 45 45L132 44 132 68 36 62Z" />
        <g transform="rotate(-14 74 61)">
          <path d="M52 79 46 20Q46 17 50 17L89 16Q92 16 92 20L95 76Z" fill={paint('note')} />
          <path d="M54 66 53 29Q58 29 59 23L80 23Q81 29 86 29L87 61" stroke="#288766" strokeWidth="2" />
          <ellipse cx="70" cy="44" rx="10" ry="12" fill="#42b583" stroke="none" />
          <path d="m66 50 0-13q12-1 7 6-1 1-10 1m0 3h7" strokeWidth="1.8" stroke="white" />
        </g>
        <g transform="rotate(19 103 43)">
          <path d="M87 71 83 22Q82 16 87 16L121 17Q127 17 126 22L128 75Z" fill={paint('note')} />
          <path d="M91 57 90 28Q96 29 96 23L114 23Q114 28 120 29L122 61" stroke="#288766" strokeWidth="2" />
          <circle cx="106" cy="41" r="8" fill="#42b583" stroke="none" />
        </g>
        <path
          d="M33 51Q36 58 49 57L131 57Q141 56 142 68L144 113Q144 127 130 127L48 126Q30 127 30 110L29 53Q29 48 33 51Z"
          fill={paint('body')}
        />
        <path
          d="M35 63Q44 66 55 64L128 64Q136 64 136 71L137 111Q137 121 126 121L46 120Q37 120 37 110Z"
          stroke="#c6eefc"
          strokeDasharray="3.9 5"
          strokeWidth="1.55"
        />
        <path d="M54 59Q96 58 129 59" stroke="#d0f4ff" strokeWidth="2.1" />
        <path
          d="M144 82 114 82Q99 82 99 95T114 109L144 108Q151 108 150 102L150 87Q149 82 144 82"
          fill="#082d50"
          opacity=".42"
          stroke="none"
        />
        <path
          d="M145 77Q153 77 152 85L151 97Q151 103 144 103L113 103Q100 102 100 90Q100 78 113 77Z"
          fill={paint('tab')}
        />
        <path d="M119 81 143 81" stroke="#ffe8ec" strokeWidth="2" />
        <circle cx="114" cy="90" r="6.1" fill="#fff" strokeWidth="2.5" />
        <circle cx="115" cy="91" r="2.7" fill="#7ad0f6" stroke="none" />
        <path d="M50 109 65 93M56 110 67 98M64 109l6-6" stroke="#88d8ff" strokeWidth="1.5" />
      </g>
      <path d="M8 50 20 53M14 30l12 10M32 21l4 10" stroke="#ef6c93" strokeWidth="4.3" strokeLinecap="round" />
      <path fill="#fff" d="m146 14 2 10 10 3-10 3-3 10-2-10-10-3 10-3Z" />
    </svg>
  )
}
