import { useContext } from 'react'
import { CoverContext, covers, findCover } from '@/shared/lib/cover'
import { Characters } from '@/shared/ui/notebook'
import { PaperSurface } from '@/shared/ui/paper-surface'
import { ChevronLeft, ChevronRight } from '@/shared/ui/pen-icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'

export function CoverPicker() {
  const choice = useContext(CoverContext)
  if (!choice) return null
  const { cover, select } = choice
  const index = covers.indexOf(cover)
  function turn(step: number) {
    const next = covers[(index + step + covers.length) % covers.length]
    if (next) select(next)
  }
  return (
    <fieldset className="cover-picker">
      <legend>Рисунок обложки</legend>
      <Characters />
      <div className="cover-choices">
        <button type="button" aria-label="Предыдущий рисунок" onClick={() => turn(-1)}>
          <PaperSurface seed="previous-cover" trace />
          <ChevronLeft />
        </button>
        <Select value={cover.id} onValueChange={(id) => select(findCover(id))}>
          <SelectTrigger aria-label="Рисунок обложки" id="cover-choice">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="cover-names" align="center" aria-label="Рисунки обложки">
            {covers.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <button type="button" aria-label="Следующий рисунок" onClick={() => turn(1)}>
          <PaperSurface seed="next-cover" trace />
          <ChevronRight />
        </button>
      </div>
      <span className="sr-only" role="status">
        {cover.label}
      </span>
    </fieldset>
  )
}
