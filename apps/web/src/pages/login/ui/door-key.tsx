/** A key on a little enamel tag. The check is drawn last when the form opens. */
export function DoorKey() {
  return (
    <svg
      className="door-key"
      aria-hidden="true"
      viewBox="0 0 202 142"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <path
        d="M27 60C49 34 58 51 84 41S162 17 171 55Q189 93 150 100C97 108 57 142 30 116C18 103 11 80 27 60Z"
        fill="#d9f3ff"
        filter="url(#brushwash)"
      />
      <g stroke="#194e70" strokeWidth="3.6">
        <g transform="rotate(-25 98 76)">
          <path d="M110 73L32 72Q24 78 30 93L39 94L40 86L47 86L48 100L61 100L63 88L112 90Z" fill="#de8f39" />
          <path d="M108 68L38 68Q30 69 29 73L29 90L38 90L39 82H49V96L60 96V84L110 85Z" fill="#ffce65" />
          <path d="M39 72L101 73" stroke="#fff3c8" strokeWidth="3.2" />
          <path d="M67 83L71 78M74 83L78 78M82 83L86 78" stroke="#c38027" strokeWidth="1.7" />
          <path
            d="M103 89C91 90 91 56 105 53C129 46 157 47 161 76C165 97 146 106 122 102Q106 101 103 89Z"
            fill="#1385bc"
          />
          <path
            d="M101 88C94 85 94 61 98 55C104 47 129 42 143 49C154 54 162 66 158 80C154 97 132 102 113 95Q105 93 101 88Z"
            fill="#57c3f5"
          />
          <path d="M103 69Q103 59 109 57L124 53M131 53L135 54" stroke="#fff" strokeWidth="4" />
          <path
            d="M105 90L112 82M110 93L117 85M116 95L121 89M122 95L125 92"
            stroke="#1885bc"
            strokeWidth="2"
          />
          <path d="M146 71A8 8 0 1 1 130 72A8 8 0 0 1 146 71Z" fill="#fff" />
        </g>
        <path d="M136 57C134 39 161 32 169 53Q174 67 158 76" strokeWidth="7.5" />
        <path d="M136 57C134 39 161 32 169 53Q174 67 158 76" strokeWidth="2.6" stroke="#fff" />
        <path
          d="M146 71Q153 66 165 68L183 89Q186 92 182 96L159 113Q153 117 150 111L133 88Q134 77 146 71Z"
          fill="#d93264"
        />
        <path
          d="M146 69Q152 65 163 66L180 87Q184 91 179 94L155 110Q153 111 150 108L133 86Q132 78 146 69Z"
          fill="#ff7796"
        />
        <path d="M138 84L150 101" stroke="#fff" strokeWidth="3" />
        <circle cx="149" cy="74" r="3.2" fill="#fff" />
        <path className="key-tick" pathLength="1" d="M148 91l9 1q-1-8 3-16" stroke="#fff" strokeWidth="5" />
      </g>
      <g className="key-sparks" stroke="#f46285" strokeWidth="5">
        <path pathLength="1" d="M90 35L84 17" />
        <path pathLength="1" d="M100 31L103 22" />
        <path pathLength="1" d="M80 44L69 36" />
      </g>
    </svg>
  )
}
