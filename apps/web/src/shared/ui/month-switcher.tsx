import { ChevronLeft, ChevronRight } from './pen-icons'
import { BrushLabel, PaperSurface } from './paper-surface'
export function MonthSwitcher({
  label,
  onPrev,
  onNext,
  onToday,
}: {
  label: string
  onPrev: () => void
  onNext: () => void
  onToday: () => void
}) {
  return (
    <div className="flip-month">
      <button type="button" aria-label="Предыдущий месяц" onClick={onPrev}>
        <PaperSurface seed="prev" />
        <ChevronLeft />
      </button>
      <strong aria-live="polite">{label}</strong>
      <button type="button" aria-label="Следующий месяц" onClick={onNext}>
        <PaperSurface seed="next" />
        <ChevronRight />
      </button>
      <button type="button" onClick={onToday}>
        <BrushLabel>Сегодня</BrushLabel>
      </button>
    </div>
  )
}
