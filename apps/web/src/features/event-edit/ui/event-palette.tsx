import { EVENT_COLORS, type EventColor } from '@balance/contracts'
import { EVENT_COLOR_CLASSES } from '@/entities/event'
import { InkText } from '@/shared/ui/ink-text'

const dabs: Record<EventColor, string> = {
  emerald:
    'M4 16q10-8 26-9l-3 2 10-1-1 2 6 1-3 2 6 3-1 3-5 3 5-.5-2 5 1 2-17 6 2 1-18 2-3-2 4-2-6 1 2-4-4-2 4-4-5 1 3-5-1-2 9-5Z',
  amber:
    'M4 17q2-6 15-8l-1 2 14-4-1 1 8 2-1 2 6 3-6 3 6-1-2 2 4 2-2 5-11 5 5-.5-9 5-4-1-16 2-2-2 4-2-7-2 2-2-4-4 6-6-4 1Z',
  rose: 'M5 19q8-11 25-12l-2 1 9-.1-1 2 6 3-3 2 6 3-1 5-4 .2 3 2-3 4-7 3 2 1-13 3 2-2-13 3-2-3-4-.5 3-4-6-1 2-4-2-2 6-5Z',
  violet:
    'M4 17q7-7 20-9l-3 2 12-3-1 3 7-1 5 6-6 2 6 1-1 5 2 3-7 3 4 2-16 4 2 1-12 1-6-2 1-2-7 1 2-5-3-1 1-3-2-5 7-4Z',
  teal: 'M3 19q4-6 16-9l-1 2 14-5-4 3 9-1 4 2-2 2 6 3-1 3-4 2 5 1-3 4 2 1-10 5 3 1-18 3 3-2-13 3-3-3 2-2-5-1 3-4-4-1 4-6Z',
  orange:
    'M5 20q4-8 14-10l-2 2 12-4-3 3 12-2-1 2 7 3-5 2 6 2-2 6 2 2-12 5 3 1-8 4 1-2-15 3 2-2-7 1-3-3 6-4-7 2-3-4 4-3-2-2 5-4Z',
}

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
        Цвет <InkText>{EVENT_COLOR_CLASSES[color].title}</InkText>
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
                <path fill={hex} d={dabs[value]} />
                <path
                  stroke={hex}
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  fill="none"
                  d="M5 13Q12 8 23 7m7 29 10-4m-23 6 5-1"
                />
                <path
                  fill="none"
                  stroke="#fff"
                  opacity=".56"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  d="m7 17 10-5m-6 7 12-6m1-2 8-1m6 11 4-2"
                />
                <path
                  d="m11 31 8-4m7 3 13-7m-17 9 16-6"
                  stroke="#203655"
                  opacity=".18"
                  strokeWidth="1.35"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  className="palette-rim"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.85"
                  strokeLinecap="round"
                  pathLength="1"
                  d="M37 6Q24 1 11 8C1 14-1 29 10 36Q21 43 36 37C48 32 49 16 40 9Q32 3 26 4"
                />
                <path
                  className="palette-check"
                  d="M14 22q4 3 6 7 6-9 14-14"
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
