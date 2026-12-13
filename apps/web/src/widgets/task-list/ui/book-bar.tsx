import { useCallback, useState, useRef } from 'react'
import { ArrowLeft, Menu, type PenIcon } from '@/shared/ui/pen-icons'
import { Characters } from '@/shared/ui/notebook'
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
        <ArrowLeft />
      </button>
      <Characters />
      {actions && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="book-icon"
              aria-label={timer ? 'Действия с таймером' : 'Действия с задачей'}
            >
              <Menu />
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
