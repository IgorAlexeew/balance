import { useLayoutEffect, useRef, type ComponentProps } from 'react'
import type { useNotifications } from '@/entities/notification'
import {
  EnableBrowserNotifications,
  useMarkNotificationsRead,
  useOpenNotificationTask,
} from '@/features/notifications'
import { fmtTime, relativeDay } from '@/shared/lib/format'
import { BrushLabel, PaperSurface } from '@/shared/ui/paper-surface'
import { Bell, Check, CheckCheck, ChevronRight, Clock3 } from '@/shared/ui/pen-icons'
import { PenTrace } from '@/shared/ui/pen-trace'
import { Button } from '@/shared/ui/button'
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { Skeleton } from '@/shared/ui/skeleton'

type Notices = { query: ReturnType<typeof useNotifications> }
export function BellButton({ unread, children, ...props }: ComponentProps<'button'> & { unread: number }) {
  return (
    <button
      type="button"
      className="notice-button"
      aria-label={unread ? 'Уведомления, непрочитанных ' + unread : 'Уведомления'}
      title="Уведомления"
      {...props}
    >
      <Bell>
        <PenTrace d={['M2.4 10Q2 4.7 6.5 2', 'M-1.6 8.3Q-1.2 2.7 3.4-.7']} />
        <PenTrace d={['M21.5 10Q22 4.6 17.4 1.8', 'M25.4 8.4Q25.3 2.4 20.7-.7']} />
      </Bell>
      {children}
      {unread > 0 && (
        <b key={unread} aria-hidden="true">
          {unread > 9 ? '9+' : unread}
        </b>
      )}
      {children && <ChevronRight />}
    </button>
  )
}
export function NotificationsBell({ query }: Notices) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <BellButton unread={query.data?.filter((n) => !n.read).length ?? 0} />
      </PopoverTrigger>
      <PopoverContent align="end" className="notice-book" aria-label="Уведомления">
        <div className="popover-scroll">
          <NoticeBook query={query} />
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function NoticeBook({ query }: Notices) {
  const notes = query.data ?? []
  const mark = useMarkNotificationsRead()
  const openTask = useOpenNotificationTask()
  const unread = notes.filter((note) => !note.read).length
  const heading = useRef<HTMLHeadingElement>(null)
  // Wait for React to replace the button with the read note. A timer can run before that commit.
  useLayoutEffect(() => {
    if (!mark.isSuccess || document.activeElement !== document.body) return
    const id = mark.variables.ids?.[0]
    const target = id ? document.getElementById('note-' + id) : heading.current
    target?.focus({ preventScroll: true })
  }, [mark.isSuccess, mark.variables])

  function read(id?: string) {
    if (!mark.isPending) mark.mutate(id ? { ids: [id] } : { all: true })
  }
  return (
    <>
      <div className="notice-heading">
        <h2 ref={heading} tabIndex={-1}>
          Уведомления
        </h2>
        {unread > 0 && (
          <button type="button" className="mark-all" aria-disabled={mark.isPending} onClick={() => read()}>
            <CheckCheck />
            <BrushLabel>Прочитать все</BrushLabel>
          </button>
        )}
      </div>
      {mark.isError && <p role="alert">Не удалось отметить прочитанным. Попробуйте ещё раз.</p>}
      {query.isError && (
        <div className="notice-failure" role="alert">
          <p>Не удалось обновить уведомления</p>
          <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
            Повторить
          </Button>
        </div>
      )}
      {query.isPending ? (
        <div className="notice-loading" role="status">
          <span className="sr-only">Загружаем уведомления…</span>
          <Skeleton />
          <Skeleton />
        </div>
      ) : notes.length === 0 ? (
        !query.isError && (
          <div className="no-notes">
            <svg
              viewBox="0 0 124 76"
              fill="none"
              stroke="#154b69"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path
                filter="url(#brushwash)"
                fill="#c5e9f9"
                stroke="none"
                d="M6 38Q7 22 43 29L96 15Q121 11 119 35Q115 55 74 61L20 66Q6 63 6 38Z"
              />
              <g transform="rotate(-8,60,45)">
                <path
                  fill="#ffdc84"
                  d="M28 52Q37 45 38 32Q39 13 55 12Q74 11 75 29Q74 45 83 52Q55 56 28 52Z"
                />
                <path fill="#fa92a4" d="M50 54Q57 71 64 54M52 11Q54 3 60 11" />
                <path
                  stroke="#b86a23"
                  strokeWidth="1.8"
                  d="M54 49q6-12 13-21m-7 21 9-15m-4 14 6-10m-1 10 3-5"
                />
                <path stroke="#fffdf3" strokeWidth="4.3" d="M44 31q0-9 7-11" />
              </g>
              <path pathLength="1" stroke="#db5677" d="M88 21.8l5 .2-5 6 6 .2" />
              <path pathLength="1" stroke="#db5677" d="M98 5.5l8 .3-9 9 9 .3" />
            </svg>
            Пока нет уведомлений
          </div>
        )
      ) : (
        <ul className="notes-list">
          {notes.map((note) => {
            const message = (
              <>
                {note.read ? <Check /> : <Clock3 />}
                <span>
                  <strong>
                    {note.title}
                    {note.taskId && <ChevronRight />}
                  </strong>
                  {note.body && <span>{note.body}</span>}
                  <time dateTime={note.createdAt}>
                    {relativeDay(note.createdAt)}, {fmtTime(note.createdAt)}
                  </time>
                </span>
              </>
            )
            if (note.read && !note.taskId) {
              return (
                <li key={note.id}>
                  <div tabIndex={-1} id={'note-' + note.id} className="read-note">
                    {message}
                  </div>
                </li>
              )
            }
            const button = (
              <button
                type="button"
                aria-disabled={!note.taskId && mark.isPending}
                className={note.read ? 'read-note' : 'unread-note'}
                onClick={() => (note.taskId ? openTask(note) : read(note.id))}
              >
                {!note.read && <PaperSurface seed={note.id} />}
                <span className="sr-only">{note.taskId ? 'Открыть задачу. ' : 'Отметить прочитанным. '}</span>
                {message}
              </button>
            )
            return (
              <li key={note.id}>{note.taskId ? <PopoverClose asChild>{button}</PopoverClose> : button}</li>
            )
          })}
        </ul>
      )}

      <EnableBrowserNotifications />
    </>
  )
}
