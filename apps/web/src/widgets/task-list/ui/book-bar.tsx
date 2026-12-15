import { useCallback, useState, useRef } from 'react'
import { ArrowLeft, type PenIcon } from '@/shared/ui/pen-icons'
import { PenTrace } from '@/shared/ui/pen-trace'
import { Characters, MenuMark } from '@/shared/ui/notebook'
import { Stopwatch } from './stopwatch'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/shared/ui/dropdown-menu'

type BookAction = { label: string; icon: PenIcon; disabled?: boolean; run: () => void }

export function BookBar({
  back,
  actions,
  timer = false,
}: {
  back: () => void
  actions?: (BookAction | undefined | false)[]
  timer?: boolean
}) {
  // Let the menu release its focus trap before moving to a row, editor or another page.
  const selected = useRef<BookAction | null>(null)
  // Keep the floating menu in the dialog's accessible reading order, outside either clipped page.
  const [host, setHost] = useState<HTMLElement | null>(null)
  const attach = useCallback(
    (node: HTMLElement | null) => setHost(node?.closest<HTMLElement>('[role="dialog"]') ?? null),
    [],
  )
  return (
    <header ref={attach} className="book-bar">
      <button
        type="button"
        className="book-icon"
        aria-label={timer ? 'Назад к подзадачам' : 'Назад к списку задач'}
        onClick={back}
      >
        <ArrowLeft>
          <PenTrace
            d={['M20 12.2Q13 11.9 4.2 12.3L12 4.5', 'M4.2 12.3L11.8 20']}
            color="var(--primary)"
            width={5}
          />
        </ArrowLeft>
      </button>
      <Characters />
      {timer && <Stopwatch />}
      {actions && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="book-icon"
              aria-label={timer ? 'Действия с таймером' : 'Действия с задачей'}
            >
              <MenuMark />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            container={host}
            align="end"
            className="book-menu"
            collisionPadding={14}
            onCloseAutoFocus={(event) => {
              const action = selected.current
              if (!action) return
              event.preventDefault()
              selected.current = null
              action.run()
            }}
          >
            {actions.map(
              (action) =>
                action && (
                  <DropdownMenuItem
                    key={action.label}
                    disabled={action.disabled}
                    onSelect={() => {
                      selected.current = action
                    }}
                  >
                    <action.icon />
                    {action.label}
                  </DropdownMenuItem>
                ),
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </header>
  )
}
