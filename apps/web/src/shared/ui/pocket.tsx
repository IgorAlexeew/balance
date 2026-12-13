import { useId } from 'react'

/** Painted notes tuck behind the glossy front fold. All highlights share the same light source. */
export function Pocket() {
  const id = useId()
  const paint = (name: string) => 'url(#' + id + name + ')'
  return (
    <svg className="pocket-art" viewBox="0 0 202 186" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={id + 'shadow'}>
          <stop stopColor="#0d4c73" stopOpacity=".55" />
          <stop offset="1" stopColor="#0d4c73" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + 'bill'} x2=".7" y2=".9">
          <stop stopColor="#e9fff0" />
          <stop offset=".46" stopColor="#86e4c2" />
          <stop offset="1" stopColor="#32ad94" />
        </linearGradient>
        <linearGradient id={id + 'edge'} x2=".14" y2="1">
          <stop stopColor="#3faee6" />
          <stop offset=".43" stopColor="#0d5d9c" />
          <stop offset=".9" stopColor="#093e71" />
          <stop offset="1" stopColor="#225c89" />
        </linearGradient>
        <radialGradient id={id + 'leather'} cx=".26" cy=".07" r=".98">
          <stop stopColor="#73d9ff" />
          <stop offset=".48" stopColor="#2baceb" />
          <stop offset=".86" stopColor="#106cbc" />
          <stop offset="1" stopColor="#06569c" />
        </radialGradient>
        <linearGradient id={id + 'rim'} x2=".22" y2="1">
          <stop stopColor="#efffff" />
          <stop offset=".5" stopColor="#3db1e7" />
          <stop offset="1" stopColor="#185983" />
        </linearGradient>
        <linearGradient id={id + 'clasp'} x2=".14" y2="1">
          <stop stopColor="#ffbfd2" />
          <stop offset=".18" stopColor="#fff0f8" />
          <stop offset=".32" stopColor="#ff92bf" />
          <stop offset=".7" stopColor="#fa598d" />
          <stop offset="1" stopColor="#bb326e" />
        </linearGradient>
        <radialGradient id={id + 'stud'} cx=".35" cy=".2" r=".8">
          <stop stopColor="#ffffff" />
          <stop offset=".56" stopColor="#9bdfec" />
          <stop offset=".75" stopColor="#2d82b3" />
          <stop offset="1" stopColor="#c0f6ff" />
        </radialGradient>
        <g id={id + 'note'} strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M1 82 0 7Q0 0 6 0H44Q50 0 50 6V82Z"
            fill={paint('bill')}
            stroke="#148678"
            strokeWidth="2"
          />
          <path d="M5 64V15Q13 14 13 6H37Q37 14 44 14V63" stroke="#279b80" strokeWidth="2.3" />
          <path d="M1 43V7Q1 2 6 2H43" stroke="#fff" strokeWidth="2" />
          <ellipse cx="25" cy="33" rx="14" ry="15" fill="#22aa87" />
          <path d="M22 42V25H28C35 25 35 34 28 34H18M18 38H28" stroke="#eefff5" strokeWidth="3" />
        </g>
      </defs>
      <ellipse cx="105" cy="163" rx="85" ry="15" fill={paint('shadow')} />
      <ellipse cx="97" cy="162" rx="55" ry="7" fill={paint('shadow')} />
      <g transform="rotate(-9 96 87)" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M26 76Q23 50 48 48L149 45Q172 44 174 60L178 123Q179 145 161 147L45 148Z"
          fill={paint('edge')}
        />
        <path d="M34 70C34 62 37 58 47 57L157 53Q167 53 167 60L168 94 35 93Z" fill="#073f70" />
        <use href={'#' + id + 'note'} transform="translate(69 21) rotate(-21 26 60)" />
        <use href={'#' + id + 'note'} transform="translate(103 18) rotate(18 26 66)" />
        <path
          d="M29 61C25 74 40 77 51 77L153 74Q175 74 176 95L177 133Q177 157 158 157H48Q24 157 24 134V83Q24 68 29 61Z"
          fill={paint('edge')}
        />
        <path
          d="M28 66Q30 78 51 78L149 75Q169 75 169 91V132Q169 151 151 151L51 152Q27 152 27 131Z"
          fill={paint('leather')}
          stroke={paint('rim')}
          strokeWidth="2.2"
        />
        <path
          d="M28 77C36 87 49 85 60 85L145 83Q161 82 161 95V130Q161 143 149 143L52 144Q35 145 35 132V92"
          stroke="#dbf9ff"
          strokeOpacity=".8"
          strokeWidth="1.8"
          strokeDasharray="3 5"
        />
        <path d="m43 79 21 .4m12 .1 63-2.7" stroke="#fff" strokeWidth="2.4" />
        <path d="M31 94 31 130Q31 146 48 148" stroke="#96dfff" strokeWidth="1.8" />
        <path
          d="M50 132Q67 145 102 145L151 143Q165 143 163 130L162 86C145 91 145 109 122 119Q108 126 50 132Z"
          fill="#1e6daf"
          opacity=".14"
        />
        <path d="M118 105H178L177 137 123 139C98 139 98 105 118 105Z" fill="#082454" opacity=".34" />
        <path
          d="M119 97H172Q184 96 184 108V122Q184 133 172 133L119 135C92 136 92 97 119 97Z"
          fill="#972f67"
        />
        <path
          d="M120 97 172 96Q182 96 182 103V121Q182 128 174 128L119 131C97 131 96 97 120 97Z"
          fill={paint('clasp')}
        />
        <path d="M126 99 164 98M170 98H174" stroke="#fff" strokeWidth="2.6" />
        <circle cx="121" cy="114" r="11.5" fill="#a71e62" />
        <circle cx="121" cy="113" r="10.2" fill={paint('stud')} />
        <ellipse cx="118" cy="109" rx="3.9" ry="2.1" fill="white" transform="rotate(-22 118 109)" />
      </g>
      <path d="M6 80 20 81M7 56l16 11M24 39l7 15" stroke="#ef7093" strokeWidth="5.4" strokeLinecap="round" />
      <path fill="#fff" d="M177 5c1 13 5 17 16 17-11 2-14 3-16 17-3-13-5-15-17-17 11-2 15-3 17-17Z" />
    </svg>
  )
}
