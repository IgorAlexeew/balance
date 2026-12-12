import { useState, type ReactNode } from 'react'

const lines = [
  ['M5 18Q16 14 29 6', 'M6 29Q18 30 32 28', 'M5 40Q17 44 30 51'],
  ['M5 17Q16 12 30 6', 'M6 28Q20 27 32 25', 'M5 39Q18 43 29 50'],
]

/** A fresh SVG pair on activation keeps rapid clicks independent of previous frames. */
export function InkBurst({
  children,
  className = '',
  onClick,
  expanded,
  controls,
  disabled,
}: {
  children: ReactNode
  className?: string
  onClick: () => void
  expanded?: boolean
  controls?: string
  disabled?: boolean
}) {
  const [stamp, setStamp] = useState(0)
  return (
    <button
      className={'ink-hit ' + className}
      type="button"
      disabled={disabled}
      aria-controls={controls}
      aria-expanded={expanded}
      onClick={() => {
        setStamp((n) => n + 1)
        onClick()
      }}
    >
      {children}
      {stamp > 0 && (
        <span className="ink-rays" key={stamp} aria-hidden="true">
          {lines.map((paths, i) => (
            <svg
              key={i}
              viewBox="0 0 36 58"
              fill="none"
              stroke="currentColor"
              strokeWidth="4.45"
              strokeLinecap="round"
            >
              {paths.map((path) => (
                <path key={path} d={path} pathLength={1} strokeDasharray="1 3" />
              ))}
            </svg>
          ))}
        </span>
      )}
    </button>
  )
}
