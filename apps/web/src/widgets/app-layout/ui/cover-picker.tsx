import { useContext, useId, useState } from 'react'
import { CoverContext, covers, coverStyles, findCover, type CoverStyle } from '@/shared/lib/cover'
import { Characters } from '@/shared/ui/notebook'
import { usePenStroke } from '@/shared/ui/use-pen-stroke'
import { PaperSurface } from '@/shared/ui/paper-surface'
import { ChevronLeft, ChevronRight } from '@/shared/ui/pen-icons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'

export function CoverPicker() {
  const choice = useContext(CoverContext)
  const styleGroup = useId()
  if (!choice) return null
  const { cover, select, style, selectStyle } = choice
  const index = covers.indexOf(cover)
  function turn(step: number) {
    const next = covers[(index + step + covers.length) % covers.length]
    if (next) select(next)
  }
  return (
    <fieldset className="cover-picker">
      <legend>Рисунок обложки</legend>
      <div className="cover-proof">
        <svg aria-hidden="true" viewBox="0 0 310 113" preserveAspectRatio="none">
          <path fill="#cbecfa" d="M0 18Q0 3 11 2L58 0C48 4 47 15 39 24C30 35 14 35 0 47Z" />
          <path fill="#ffdae4" d="M249 1Q277 0 295 2Q309 2 309 23L308 49C295 36 275 36 266 19Q260 6 249 1Z" />
          <path fill="none" stroke="#7ab5ce" strokeWidth="1.7" d="m8 25 4-7m1 7 6-11m-2 12 7-10m-3 10 4-6" />
          <path
            fill="none"
            stroke="#d97d98"
            strokeWidth="1.7"
            d="m284 22 5-9m-1 11 6-11m-2 12 7-10m-2 10 4-6"
          />
        </svg>
        <Characters />
      </div>
      <fieldset className="cover-styles">
        <legend className="sr-only">Стиль обложки</legend>
        {coverStyles.map((item) => (
          <CoverOption
            key={item.id}
            group={styleGroup}
            item={item}
            selected={style === item}
            select={() => selectStyle(item)}
          />
        ))}
      </fieldset>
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

function CoverOption({
  item,
  group,
  selected,
  select,
}: {
  item: CoverStyle
  group: string
  selected: boolean
  select: () => void
}) {
  const [preview, setPreview] = useState(false)
  const stroke = usePenStroke(selected || preview)
  return (
    <label
      onPointerEnter={(e) => setPreview(e.pointerType !== 'touch')}
      onPointerLeave={() => setPreview(false)}
      onPointerCancel={() => setPreview(false)}
    >
      <input
        type="radio"
        className="sr-only"
        name={group}
        value={item.id}
        checked={selected}
        onChange={select}
      />
      {item.label}
      <svg aria-hidden="true" viewBox="0 0 108 12">
        {item.id === 'book' ? (
          <>
            <path {...stroke} stroke="#154871" d="M3 6Q29-2 53 8Q79-1 104 5" />
            <path pathLength="1" stroke="#ef698a" d="M2 7L13 4M20 6l-4 3m10-3-4 3" />
            <path pathLength="1" stroke="#5bb8d7" d="M96 4l10 2" />
          </>
        ) : (
          <>
            <path {...stroke} stroke="#1783ba" strokeWidth="4" d="M6 5C29 0 54 12 74 6Q94 1 101 4" />
            <path pathLength="1" stroke="#6ac6e8" d="M4 10Q11 7 18 7" />
            <path pathLength="1" stroke="#f36883" d="M87 7l7 3m2-3 6 2" />
          </>
        )}
      </svg>
    </label>
  )
}
