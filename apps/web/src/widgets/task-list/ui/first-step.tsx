import { useId } from 'react'

/** Leave the dashed line in place and uncover it along the route to the flag. */
export function FirstStep() {
  const mask = useId()
  const route = 'M32 84Q48 62 70 67C99 79 100 48 78 50C59 53 73 91 127 61'
  return (
    <div className="empty-steps">
      <svg viewBox="0 0 214 118" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <mask id={mask}>
          <path className="first-route" d={route} stroke="#fff" pathLength="1" strokeWidth="7" />
        </mask>
        <path
          d="M22 68C67 67 94 29 138 33C192 36 201 78 160 85C115 94 96 88 59 99C26 107 3 82 22 68Z"
          fill="#d2f0fc"
          filter="url(#brushwash)"
        />
        <path
          d={route}
          stroke="#22628d"
          strokeWidth="3.2"
          strokeDasharray="5 7"
          mask={'url(#' + mask + ')'}
        />
        <path
          d="M35 83C35 91 23 90 23 84C21 76 35 75 35 83Z"
          fill="white"
          stroke="#22628d"
          strokeWidth="3.4"
        />
        <path
          d="M100 101L108 92M110 101L119 92M120 102L129 93M131 102L139 93M142 102L149 94"
          stroke="#7ab8d2"
          strokeWidth="2"
        />
        <g stroke="#174e70" strokeWidth="3.2">
          <path d="M66 96Q64 88 66 84L96 83L95 73L120 72L122 59L154 58Q156 80 153 94Z" fill="#fffdf8" />
          <path d="M80 96L82 84L106 84L107 74L132 73L134 60L155 58L154 94Z" fill="#69c8f4" />
          <path d="M137 58Q138 36 140 16" strokeWidth="4.3" />
          <path d="M140 18C154 10 163 29 188 23L176 35L184 46C167 53 152 33 139 40Z" fill="#ff7397" />
        </g>
        <path d="M145 23Q149 22 161 28" stroke="white" strokeWidth="3.4" />
        <path d="M124 92L136 75M131 93L144 74M139 92L149 78M146 92L150 86" stroke="#298abc" strokeWidth="2" />
        <path d="M121 26L107 17M127 20L122 8M116 36L104 35" stroke="#f55c80" strokeWidth="4.8" />
      </svg>
      <p>С чего начнём?</p>
    </div>
  )
}
