import { EVENT_COLORS, type EventColor } from '@balance/contracts'
import { EVENT_COLOR_CLASSES } from '@/entities/event'

export function EventPalette({
  color,
  onChange,
}: {
  color: EventColor
  onChange: (color: EventColor) => void
}) {
  return (
    <fieldset className="event-palette">
      <legend>
        Цвет <span>{EVENT_COLOR_CLASSES[color].title}</span>
      </legend>
      <div>
        {EVENT_COLORS.map((value) => {
          const { title, hex } = EVENT_COLOR_CLASSES[value]
          return (
            <label key={value} title={title}>
              <input
                type="radio"
                name="color"
                value={value}
                aria-label={title}
                checked={value === color}
                onChange={() => onChange(value)}
              />
              <svg viewBox="0 0 48 44" aria-hidden="true">
                <path
                  fill={hex}
                  stroke="#244562"
                  strokeOpacity=".24"
                  strokeWidth="1.15"
                  d="M4 23Q6 10 18 8C32-1 48 12 44 24Q43 34 31 37C13 42 2 34 4 23Z"
                />
                <path fill="#fff" opacity=".46" d="M9 22Q14 9 25 10Q14 14 9 22Zm19-12 6 2-1 1-5-2Z" />
                <path
                  d="M9 31Q25 37 39 28"
                  stroke="#151410"
                  opacity=".12"
                  strokeWidth="2"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  className="palette-check"
                  d="M14 22L20 28 34 15"
                  stroke="#141414"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                  pathLength="1"
                />
              </svg>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
