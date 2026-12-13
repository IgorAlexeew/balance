import { useId } from 'react'

/** Приглашение. Письмо и клапаны конверта нарисованы отдельными слоями. */
export function InviteLetter() {
  const id = useId()
  const paint = (name: string) => 'url(#' + id + name + ')'
  return (
    <svg className="invite-letter" viewBox="0 0 202 144" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id + 'pocket'} x1=".7" x2=".2" y2="1">
          <stop stopColor="#0e7ca7" />
          <stop offset=".34" stopColor="#015683" />
          <stop offset="1" stopColor="#24b0cf" />
        </linearGradient>
        <linearGradient id={id + 'paper'} x2=".12" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".44" stopColor="#f4fbff" />
          <stop offset=".86" stopColor="#b2e2f5" />
        </linearGradient>
        <linearGradient id={id + 'shell'} x1=".35" x2=".6" y2="1">
          <stop stopColor="#effeff" />
          <stop offset=".06" stopColor="#b4f7ff" />
          <stop offset=".2" stopColor="#5ddfff" />
          <stop offset=".69" stopColor="#19acf4" />
          <stop offset="1" stopColor="#028ccd" />
        </linearGradient>
        <linearGradient id={id + 'fold'} x1=".2" x2=".8" y2="1">
          <stop stopColor="#15bceb" />
          <stop offset=".18" stopColor="#acfbff" />
          <stop offset=".54" stopColor="#20cdfb" />
          <stop offset="1" stopColor="#007abc" />
        </linearGradient>
        <radialGradient id={id + 'heart'} cx=".37" cy=".2" r=".84">
          <stop stopColor="#ffbfcc" />
          <stop offset=".42" stopColor="#ff5488" />
          <stop offset=".78" stopColor="#fa206d" />
          <stop offset=".95" stopColor="#ca1553" />
          <stop offset="1" stopColor="#fc528d" />
        </radialGradient>
        <radialGradient id={id + 'shade'}>
          <stop stopColor="#095d84" stopOpacity=".33" />
          <stop offset="1" stopColor="#095d84" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="106" cy="130" rx="74" ry="12" fill={paint('shade')} />
      <g transform="rotate(-7 104 82)" strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M37 54L89 11Q101 1 112 10L160 51Q166 56 165 62L163 114Q163 128 151 128H50Q37 128 37 118Z"
          fill={paint('pocket')}
          stroke="#075882"
          strokeWidth="2"
        />
        <path d="M37 55Q84 11 98 9Q104 7 110 12L154 51" fill="none" stroke="#1dbff0" strokeWidth="3" />
        <g transform="rotate(13 102 70)">
          <path
            d="M53 85L54 32Q53 23 62 23L141 22Q150 22 150 31L149 88L103 109Z"
            fill="#9ad9ef"
            stroke="#286581"
            strokeWidth="1.7"
          />
          <path
            d="M54 85L55 29Q54 20 64 20L142 19Q151 19 151 28L150 85L103 106Z"
            fill={paint('paper')}
            stroke="#186287"
            strokeWidth="1.6"
          />
          <path
            d="M70 59L86 59M122 59L136 59M68 69L136 69M77 79L127 79"
            fill="none"
            stroke="#bbe2f0"
            strokeWidth="3.2"
          />
          <path
            d="M100 67C90 60 76 48 81 39C85 30 95 30 102 40C110 28 127 31 125 43C124 52 114 60 105 67Q102 70 100 67Z"
            fill="#2c5e93"
            opacity=".22"
          />
          <path
            d="M101 64C88 56 76 46 81 36C85 27 96 29 102 37C110 25 126 27 126 39C126 49 114 57 106 64Q104 66 101 64Z"
            fill={paint('heart')}
            stroke="#be164f"
            strokeWidth="1.8"
          />
          <path
            d="M85 43Q83 34 92 34M108 36Q113 30 119 34M85 47l1 1"
            stroke="#fff"
            strokeWidth="2.9"
            fill="none"
          />
          <path d="M120 45Q116 52 108 57" fill="none" stroke="#ff9db7" strokeWidth="1.7" />
        </g>
        <path
          d="M36 55Q42 55 96 92L51 125Q39 126 38 114Z"
          fill={paint('fold')}
          stroke="#075e8b"
          strokeWidth="1.7"
        />
        <path
          d="M165 56L164 113Q164 124 153 126L104 94Q143 68 165 56Z"
          fill={paint('fold')}
          stroke="#025782"
          strokeWidth="2"
        />
        <path
          d="M40 118L91 87Q100 81 112 87L162 120Q160 127 152 127H50Q42 127 40 118Z"
          fill={paint('shell')}
          stroke="#075786"
          strokeWidth="1.9"
        />
        <path
          d="M41 63Q60 76 76 84M42 69L43 103M48 117L92 91Q102 86 110 91L148 115M159 69L158 103"
          strokeWidth="2.4"
          stroke="#fff"
          fill="none"
          opacity=".88"
        />
        <path d="M57 123Q117 123 143 122" stroke="#006dae" strokeWidth="1.8" fill="none" />
      </g>
      <path
        d="M22 79Q18 76 10 76M22 68Q17 61 10 58M29 56L25 46M175 58Q181 52 191 48M179 67Q188 65 193 66"
        stroke="#ed5c83"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M164 14Q165 26 175 26Q165 28 164 39Q162 27 153 26Q162 25 164 14M177 9Q178 15 183 16Q177 17 177 22Q176 17 171 16Q176 15 177 9"
        stroke="#54b5da"
        fill="#fff"
        strokeLinejoin="round"
      />
    </svg>
  )
}
