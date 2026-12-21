import { useId } from 'react'
import type { MailProvider } from '@balance/contracts'

/** Один и тот же рисунок на обложке и рядом с подключёнными ящиками. */
export function MailArt() {
  const hatch = useId()
  return (
    <svg
      viewBox="0 0 372 176"
      className="mail-art"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <defs>
        <pattern id={hatch} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <path d="M1 0v6" stroke="#14638c" strokeWidth="1.25" />
        </pattern>
      </defs>
      <path
        d="M54 103Q85 69 151 65T264 54Q301 60 313 98L307 97L314 107L310 108Q314 123 287 130L293 132Q245 144 162 142T55 133L61 131Q36 121 54 103Z"
        fill="#def4ff"
      />
      <path d="M74 139q34 6 80 4m113-6 28-5" stroke="#bce6f7" strokeWidth="3" />
      <g strokeWidth="2.8" stroke="#13618b">
        <path d="M39 92c-8-27 30-45 44-16l3 17" fill="#ffd465" />
        <path d="M45 79q5-10 15-10" stroke="white" />
        <path d="M31 57l5 6m14-20 1 9m26-7-4 9m21 4-6 5" stroke="#f4973d" strokeWidth="3.6" />
        <path d="M16 107q-8-1-6-9 4-13 18-9c2-20 32-19 34 1q14-7 19 6 20-6 22 12-29 1-87-1Z" fill="white" />
        <path d="M24 115h17m11 1 32 .4M306 128l39-.7m-26 8 11-.3" stroke="#76c9ea" />
        <path d="M286 120q1-18 17-13c3-15 18-17 26-9 11-27 40-12 37 15q-1 6-7 6Z" fill="#fff" />
        <path d="M286 57q6-8 12 0 3-10 13-9m3 22q6-5 10 1 2-6 9-7" stroke="#52afd5" strokeWidth="3.2" />
      </g>
      <path
        className="mail-trail"
        pathLength="1"
        d="M18 127C53 157 128 153 115 119 103 88 64 133 127 138Q159 141 182 117"
        stroke="#187ba6"
        strokeWidth="2.9"
        strokeDasharray=".034 .04"
      />
      <g transform="rotate(-7 193 92)" stroke="#10537a" strokeWidth="3.5">
        <path d="M130 75Q150 51 185 20q10-8 18 2 36 29 60 54l-36 60-74-3Z" fill="#42a6d3" />
        <path d="M138 70q17-18 42-38l77 37-66 59Z" fill={'url(#' + hatch + ')'} stroke="none" />
        <g transform="rotate(13 193 79)">
          <path d="M145 33Q179 31 237 32q6-.2 6 6l-3 72-93 14-7-84q-.6-7 5-7Z" fill="white" />
          <path d="M151 44q41-3 82-2m-5 7-1 33" stroke="#c6e7f6" strokeWidth="2.3" />
          <path d="M157 57Q180 56 196 56m-38 12 47-1m-47 13 57-1" stroke="#569fc1" strokeWidth="3.2" />
          <path
            d="m219 45 4.5 9.7 10.5 1-8 7.6 1.8 10-9.2-5.3-9.2 4.1 2.8-9.2-7.3-8.5 10.2-.5Z"
            fill="#ffcf54"
            stroke="#c87819"
            strokeWidth="2.3"
          />
          <path d="m216.5 57.8 2-4.1" stroke="white" strokeWidth="2.3" />
        </g>
        <path d="M130 75q22 9 65 40 30-19 68-39l.6 67q0 7-7 7-59 2-119 0-7-.2-7-7Z" fill="#79cff4" />
        <path
          d="M134 85l36 19-33 34Zm122 1 3 55-32-37Z"
          stroke="none"
          fill={'url(#' + hatch + ')'}
          opacity=".65"
        />
        <path d="M132 147q27-24 57-42 6-4 12-.2 37 23 60 44-66 4-124 1Z" fill="#b3e8fb" />
        <path d="M145 142q21-17 44-32m27 6q28 17 36 27" stroke="white" strokeWidth="3" />
        <path
          d="M230 132l7 6m-5-8 13 11m-2-4 8 7"
          className="mail-hatching"
          stroke="#3d9ac3"
          strokeWidth="1.5"
        />
        <path d="M145 155q47 2 95 0" stroke="#529fbe" strokeWidth="1.9" />
      </g>
      <path
        d="m113 55-11-3m18-9-10-10m23 3-3-13m127 11 7-12m1 19 16-8m-11 20 11-1"
        stroke="#ee638a"
        strokeWidth="4.3"
        className="mail-rays"
        pathLength="1"
      />
    </svg>
  )
}

export function ProviderMark({ provider }: { provider: MailProvider }) {
  return (
    <svg
      className="mail-stamp"
      viewBox="0 0 56 52"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform="rotate(-6 28 26)">
        <path
          fill={provider === 'yandex' ? '#fff0ed' : '#dcf3ff'}
          stroke={provider === 'yandex' ? '#ec8e84' : '#55a0c9'}
          strokeWidth="1.9"
          d="M6 4Q26 2 49 4l1 44-44 .6Q4 28 6 4Z"
        />
        <path stroke="white" strokeWidth="3.8" strokeDasharray="1 5" d="M6 4H49V48H6Z" />
        {provider === 'yandex' ? (
          <path stroke="#de403c" strokeWidth="5.1" d="M35 39q-.5-11.2.1-26-16-1-16 8-.4 6 10 8L19 39" />
        ) : (
          <g stroke="#115b9d" strokeWidth="3.7">
            <path d="M35 37c-26 12-31-28-6-26 18 1 18 25 6 22q-2-.5-2-3l1-9" />
            <path fill="#ffcf56" d="M33 25c1-8-12-9-12 2s12 7 12-2Z" />
          </g>
        )}
      </g>
    </svg>
  )
}
