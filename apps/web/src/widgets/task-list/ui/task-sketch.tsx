import type { TaskFilter } from '@balance/contracts'

function TeaBreak() {
  return (
    <g stroke="#154969" strokeWidth="3.1">
      <path d="M25 102Q52 93 98 99Q163 90 197 99Q205 107 181 116C141 131 26 124 25 102Z" fill="#68c7ed" />
      <path d="M24 99Q29 88 100 90C193 86 209 95 192 104Q171 115 102 113T24 99Z" fill="#fff" />
      <path stroke="#52a7d2" strokeWidth="1.8" d="M49 103q17 7 87 4m12 0 14-1m6-1 6-1" />
      <path fill="#fbe8e0" d="M145 48C197 34 202 89 148 92L144 80Q180 80 174 62Q170 54 145 62Z" />
      <path fill="#ffb5c3" d="M57 44C58 89 68 108 108 106Q157 106 155 43Q111 31 57 44Z" />
      <path fill="white" d="M57 42C63 33 155 34 155 42Q155 51 108 52C83 53 59 51 57 42Z" />
      <path fill="#b7744b" stroke="none" d="M66 44Q94 39 144 43C136 50 78 52 66 44Z" />
      <path fill="#fff6ec" stroke="none" d="M107 67c9-16 33-1 0 21-34-21-9-36 0-21Z" />
      <path stroke="white" strokeWidth="4.3" d="M67 56q0 12 4 19" />
      <path stroke="#bd4f74" strokeWidth="1.85" d="m122 100 7-11m-1 10 13-21m-5 16 9-16m-2 9 5-10" />
      {['M89 26C72 21 99 15 86 9', 'M106 27C99 21 114 14 106 3', 'M124 27c-8-6 7-9 5-17'].map((d) => (
        <path key={d} d={d} stroke="#57b0d7" pathLength="1" className="pencil-lines" />
      ))}
      <path stroke="#f3a133" strokeWidth="4" d="M45 42 27 33m15 22-18-1m28-23-8-12" />
    </g>
  )
}

function OnTime() {
  return (
    <g stroke="#184968" strokeWidth="3.3">
      <path d="m78 107-3 17q5 6 16-7m43-4 9 10q5 2 6-3l-5-16" fill="#fbda67" />
      <path d="M82 34Q66 10 53 31T76 47M134 29Q139 7 159 21T151 46" fill="#ff8fad" />
      <path d="M86 29 79 21m60 7 6-8M97 24l-1-11 20-1 1 11" fill="#c2e9fc" />
      <path d="M109 19C44 20 41 117 108 120C177 122 178 17 109 19Z" fill="#ffdf77" />
      <path d="M108 28C54 29 56 110 107 111C164 114 166 26 108 28Z" fill="#fffffa" />
      <path d="M108 35v6m-32 31 6 .5m27 28-.3-6M144 69l-6 .1" stroke="#34719a" />
      <path d="M94 61l16 10 15-24" strokeWidth="4" pathLength="1" className="pencil-lines" />
      <path stroke="#d89137" strokeWidth="1.8" d="m71 97 4-2m-1 7 5-4m-1 8 5-4m0 8 4-5m1 8 4-5" />
      <path
        d="M158 81Q134 81 134 104C134 134 181 137 181 103Q182 81 158 81Z"
        fill="#b7f0d8"
        stroke="#175c51"
      />
      <path
        stroke="#138257"
        strokeWidth="5.6"
        d="m146 105 8 7 16-19"
        className="pencil-lines pencil-checks"
        pathLength="1"
      />
      <path stroke="#ef6483" strokeWidth="4" d="M49 44 31 35m12 23-19-2m32-26-8-10" />
      <path stroke="#78bcae" strokeWidth="2" d="m59 124 14-1m32 4 31-1m39-1 13-1" />
    </g>
  )
}

function LostPage({ error }: { error: boolean }) {
  return (
    <g stroke="#184968" strokeWidth="3">
      <path fill="#8ad2ee" d="M52 32L137 14L152 102 65 119Z" />
      <path fill="#fffffe" d="M43 24C67 21 112 9 127 10L145 93 130 111 60 124Z" />
      <path fill="#def4fc" d="m130 111-4-15 19-3Z" />
      <path d="M62 42l49-10" stroke="#f26f8b" strokeWidth="4" pathLength="1" className="pencil-lines" />
      <path
        d="m66 57 48-9M69 72l30-6M71 88l43-10m-40 23 24-5"
        stroke="#6babc7"
        strokeWidth="2.8"
        pathLength="1"
        className="pencil-lines"
      />
      <path d="m125 100 16-13 34 27q7 6 0 13-6 8-14 3Z" fill="#ff91a4" />
      <path d="m148 95 17 15" stroke="#fff" />
      <path d="M138 36C179 39 173 101 136 101C93 102 89 34 138 36Z" fill="#67c9ee" />
      <path d="M137 43C165 44 166 94 136 94C103 94 101 43 137 43Z" fill={error ? '#ffe9e8' : '#eafaff'} />
      <path d="M119 61q1-6 9-10" stroke="#fff" strokeWidth="5" />
      <path
        d={error ? 'M136 55v17m0 9 .1-.4' : 'M130 60q5-10 14-5 8 7-2 13l-6 4v1.5m0 8 .1-.2'}
        stroke="#ce496c"
        strokeWidth="4.7"
        className="pencil-lines pencil-checks"
        pathLength="1"
      />
      <path stroke="#1876a0" strokeWidth="1.8" d="m81 125 21-1m7-2 10-.4m-8-5 15-.8" />
      <path stroke="#eb6887" strokeWidth="4" d="m166 32 7-14m5 21 14-11m-10 24 11-2" />
    </g>
  )
}

export type TaskScene = Exclude<TaskFilter, 'all'> | 'error' | 'missing'

export function TaskSketch({ scene }: { scene: Exclude<TaskScene, 'done'> }) {
  const wash = scene === 'overdue' ? '#d1f4e3' : scene === 'error' ? '#ffe0e8' : '#d7f0fb'
  return (
    <svg viewBox="0 0 224 142" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path
        filter="url(#brushwash)"
        fill={wash}
        d="M21 62Q59 67 97 53C147 34 186 44 201 59Q233 95 198 110C161 118 153 126 86 127Q13 131 12 103Q2 79 21 62Z"
      />
      {scene === 'todo' ? (
        <TeaBreak />
      ) : scene === 'overdue' ? (
        <OnTime />
      ) : (
        <LostPage error={scene === 'error'} />
      )}
    </svg>
  )
}
