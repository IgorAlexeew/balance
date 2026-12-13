import { BrushLabel } from '@/shared/ui/paper-surface'
import { useState, useLayoutEffect, useRef } from 'react'
import { useMediaQuery } from '@/shared/lib/use-media-query'
import { ArrowLeft, CalendarDays, Menu, X, Sun, ListTodo, Users, Wallet } from '@/shared/ui/pen-icons'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useNewNotificationsToaster } from '@/features/notifications'
import { GroupSwitcher, GroupOptions, GroupButton } from '@/features/switch-group'
import { useSyncTimezone } from '@/features/sync-timezone'
import { Brand, ChapterWash } from '@/shared/ui/notebook'
import { routes } from '@/shared/config'
import { Profile, ProfileButton, ProfileMenu } from './profile-menu'
import { usePaperColor } from './use-paper-color'
import { Popover, PopoverTrigger, PopoverContent } from '@/shared/ui/popover'
import { useNotifications } from '@/entities/notification'
import { NotificationsBell, NoticeBook, BellButton } from './notifications-bell'

const NAV_ITEMS = [
  { to: routes.dashboard, label: 'Сегодня', icon: Sun },
  { to: routes.tasks, label: 'Задачи', icon: ListTodo },
  { to: routes.budget, label: 'Бюджет', icon: Wallet },
  { to: routes.calendar, label: 'Календарь', icon: CalendarDays },
  { to: routes.family, label: 'Семья', icon: Users },
]

function Sections({ navigate }: { navigate?: () => void }) {
  return (
    <nav aria-label="Основная навигация">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} end onClick={navigate}>
          <Icon />
          <BrushLabel>{label}</BrushLabel>
        </NavLink>
      ))}
    </nav>
  )
}

type PocketPage = 'sections' | 'profile' | 'notices' | 'groups'
const panelClass = {
  sections: 'section-index',
  profile: 'profile-menu',
  notices: 'notice-book',
  groups: 'scope-options',
}
const titles = {
  sections: 'Разделы блокнота',
  profile: 'Профиль',
  notices: 'Уведомления',
  groups: 'Личное и семья',
}

function PocketMenu({
  paper,
  notifications,
}: {
  paper: ReturnType<typeof usePaperColor>
  notifications: ReturnType<typeof useNotifications>
}) {
  const [open, setOpen] = useState(false)
  const [page, show] = useState<PocketPage>('sections')
  const body = useRef<HTMLDivElement>(null)
  const anchor = useRef<string | null>(null)
  const unread = notifications.data?.filter((n) => !n.read).length ?? 0
  const close = () => {
    setOpen(false)
    show('sections')
    anchor.current = null
  }
  useLayoutEffect(() => {
    const root = body.current
    if (!root) return
    if (page === 'sections') {
      if (anchor.current)
        root.querySelector<HTMLButtonElement>('[data-page="' + anchor.current + '"]')?.focus()
      anchor.current = null
    } else {
      anchor.current = page
      root.scrollTop = 0
      root.querySelector<HTMLButtonElement>('.pocket-back')?.focus({ preventScroll: true })
    }
  }, [page])
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setOpen(true)
        else close()
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className="pocket-trigger"
          aria-label="Меню блокнота"
          data-unread={unread > 0 && !open}
        >
          {open ? <X /> : <Menu />}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className={panelClass[page]}
        align="end"
        collisionPadding={10}
        aria-label={titles[page]}
        onEscapeKeyDown={(event) => {
          if (page !== 'sections') {
            event.preventDefault()
            show('sections')
          }
        }}
      >
        <div key={page} ref={body} className="popover-scroll">
          {page === 'sections' ? (
            <>
              <Sections navigate={close} />
              <div className="tools">
                <GroupButton data-page="groups" onClick={() => show('groups')} />
                <BellButton data-page="notices" unread={unread} onClick={() => show('notices')} />
                <ProfileButton data-page="profile" onClick={() => show('profile')} />
              </div>
            </>
          ) : (
            <>
              <button type="button" className="pocket-back" onClick={() => show('sections')}>
                <ArrowLeft />
                <BrushLabel>К разделам</BrushLabel>
              </button>
              {page === 'profile' && <Profile {...paper} />}
              {page === 'notices' && <NoticeBook query={notifications} />}
              {page === 'groups' && <GroupOptions close={close} />}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

const pocketLayout = window.matchMedia('(max-width: 910px)')

/** Каркас приложения: навигация, шапка и фоновая синхронизация */
export function AppLayout() {
  const notifications = useNotifications()
  useNewNotificationsToaster(notifications.data)
  useSyncTimezone()

  const paper = usePaperColor()
  const compact = useMediaQuery(pocketLayout)
  const { pathname } = useLocation()
  const header = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const bar = header.current
    if (!bar) return
    window.scrollTo({ top: 0, behavior: 'instant' })
    const onCover = pathname === routes.dashboard
    let anchor = 0
    const update = () => {
      const y = Math.max(0, window.scrollY)
      const cover = onCover && pocketLayout.matches
      const threshold = cover ? 64 : 30
      if (y > threshold && anchor > threshold && Math.abs(y - anchor) < 8) return
      bar.toggleAttribute('data-tucked', y > (cover ? threshold : 100) && y > anchor)
      bar.toggleAttribute('data-raised', y > threshold)
      anchor = y
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [pathname])
  const tools = (
    <div className="tools">
      <GroupSwitcher />
      <NotificationsBell query={notifications} />
      <ProfileMenu {...paper} />
    </div>
  )
  return (
    <div className="notebook" data-ink={paper.ink} data-home={pathname === routes.dashboard}>
      <a className="skip" href="#content">
        Перейти к содержимому
      </a>
      <header ref={header} className="topline">
        <Link
          to={routes.dashboard}
          aria-label="Баланс, сегодня"
          onClick={(event) => {
            if (
              pathname === routes.dashboard &&
              !event.metaKey &&
              !event.ctrlKey &&
              !event.shiftKey &&
              !event.altKey &&
              event.button === 0
            ) {
              window.scrollTo({
                top: 0,
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
              })
            }
          }}
        >
          <Brand />
        </Link>
        {compact ? (
          <PocketMenu key={pathname} notifications={notifications} paper={paper} />
        ) : (
          <>
            <Sections />
            {tools}
          </>
        )}
      </header>
      <main id="content" className={pathname === routes.dashboard ? 'spread' : 'page-paper'}>
        {pathname !== routes.dashboard && <ChapterWash />}
        <Outlet />
      </main>
    </div>
  )
}
