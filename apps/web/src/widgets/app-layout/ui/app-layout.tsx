import { BrushLabel, PaperSurface } from '@/shared/ui/paper-surface'
import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { animateUnlessReduced, captureMotion } from '@/shared/lib/motion'
import { useMediaQuery } from '@/shared/lib/use-media-query'
import { ArrowLeft, CalendarDays, DrawnCross, Sun, ListTodo, Users, Wallet } from '@/shared/ui/pen-icons'
import { Link, NavLink, Outlet, useLocation, useNavigation } from 'react-router'
import { useNewNotificationsToaster } from '@/features/notifications'
import { GroupSwitcher, GroupOptions, GroupButton } from '@/features/switch-group'
import { useSyncTimezone } from '@/features/sync-timezone'
import { Brand, ChapterWash, MenuMark } from '@/shared/ui/notebook'
import { routes } from '@/shared/config'
import { Profile, ProfileButton, ProfileMenu } from './profile-menu'
import { PageTurn } from './page-turn'
import { usePaperColor } from './use-paper-color'
import { Popover, PopoverTrigger, PopoverContent } from '@/shared/ui/popover'
import { useNotifications } from '@/entities/notification'
import { NotificationsBell, NoticeBook, BellButton } from './notifications-bell'

const NAV_ITEMS = [
  {
    to: routes.dashboard,
    label: 'Сегодня',
    icon: Sun,
  },
  {
    to: routes.tasks,
    label: 'Задачи',
    icon: ListTodo,
  },
  {
    to: routes.budget,
    label: 'Бюджет',
    icon: Wallet,
  },
  {
    to: routes.calendar,
    label: 'Календарь',
    icon: CalendarDays,
  },
  {
    to: routes.family,
    label: 'Семья',
    icon: Users,
  },
]

/** Only announce a slow page download. A normal brush stroke already
 * confirms the change. A second choice cancels the previous message. */
function SectionProgress() {
  const { pathname } = useLocation()
  const next = useNavigation().location?.pathname
  const section = pathname !== next && NAV_ITEMS.find((item) => item.to === next)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    if (!section) return
    const id = window.setTimeout(() => setNotice(section.label), 210)
    return () => {
      window.clearTimeout(id)
      setNotice('')
    }
  }, [section])
  return (
    <span className="sr-only section-opening" role="status">
      {section && notice === section.label && 'Открываем раздел «' + notice + '»'}
    </span>
  )
}

function Sections({ navigate }: { navigate?: () => void }) {
  const { pathname } = useLocation()
  const turn = useMediaQuery(captureMotion)
  return (
    <nav aria-label="Основная навигация">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} end viewTransition={turn && to !== pathname} onClick={navigate}>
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
  const [page, setPage] = useState<PocketPage>('sections')
  const formerHeight = useRef(0)
  const body = useRef<HTMLDivElement>(null)
  const anchor = useRef<string | null>(null)
  const unread = notifications.data?.filter((n) => !n.read).length ?? 0
  const show = (next: PocketPage) => {
    formerHeight.current = body.current?.getBoundingClientRect().height ?? 0
    setPage(next)
  }
  const close = () => {
    setOpen(false)
    anchor.current = null
  }
  useLayoutEffect(() => {
    const root = body.current
    if (!root) return
    if (formerHeight.current) {
      animateUnlessReduced(
        root,
        {
          height: [formerHeight.current + 'px', root.getBoundingClientRect().height + 'px'],
          overflow: ['clip', 'clip'],
        },
        { duration: 222, easing: 'cubic-bezier(.15,.55,.3,1)' },
      )
      formerHeight.current = 0
    }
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
        if (next) {
          setPage('sections')
          setOpen(true)
        } else close()
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className="pocket-trigger"
          aria-label="Меню блокнота"
          data-unread={unread > 0 && !open}
        >
          {open ? <DrawnCross /> : <MenuMark />}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className={'pocket-sheet ' + panelClass[page]}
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
  const turn = useMediaQuery(captureMotion)
  const { pathname, search } = useLocation()
  const header = useRef<HTMLElement>(null)
  const brand = useRef<HTMLAnchorElement>(null)
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  useLayoutEffect(() => {
    const bar = header.current
    const link = brand.current
    if (!bar || !link) return
    const cover = compact && pathname === routes.dashboard
    const threshold = cover ? 64 : 30
    let anchor = 0
    const update = () => {
      const y = Math.max(0, window.scrollY)
      if (y > threshold && anchor > threshold && Math.abs(y - anchor) < 8) return
      bar.toggleAttribute('data-tucked', y > (cover ? threshold : 100) && y > anchor)
      bar.toggleAttribute('data-raised', y > threshold)
      // The strip is still visible while it clears the portrait. Retire
      // its link immediately so a quick Shift+Tab cannot follow it offscreen.
      const hidden = cover && y <= threshold
      if (hidden && document.activeElement === link) {
        bar.querySelector<HTMLButtonElement>('.pocket-trigger')?.focus({ preventScroll: true })
      }
      link.toggleAttribute('inert', hidden)
      anchor = y
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [compact, pathname])
  const tools = (
    <div className="tools">
      <GroupSwitcher />
      <NotificationsBell query={notifications} />
      <ProfileMenu {...paper} />
    </div>
  )
  return (
    <div className="notebook" data-ink={paper.ink} data-home={pathname === routes.dashboard}>
      <SectionProgress />
      <PageTurn />
      <a className="skip" href="#content" aria-label="Перейти к содержимому">
        <PaperSurface seed="skip" />
        <BrushLabel>К содержимому</BrushLabel>
        <svg
          aria-hidden="true"
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.7"
        >
          <path pathLength="1" d="M5 4Q4 14 12 14L19 13M14 8l5 5-5 5.5" />
        </svg>
      </a>
      <header
        ref={header}
        className="topline"
        data-book={new URLSearchParams(search).get('task') ? '' : undefined}
      >
        {/* On a phone the cover link belongs to the scrolling bar. Mount it
            hidden instead of fading the previous chapter's logo over the faces. */}
        <Link
          ref={brand}
          key={compact && pathname === routes.dashboard ? 'cover' : 'bar'}
          to={routes.dashboard}
          viewTransition={turn && pathname !== routes.dashboard}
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
      <main id="content" tabIndex={-1} className={pathname === routes.dashboard ? 'spread' : 'page-paper'}>
        {pathname !== routes.dashboard && <ChapterWash key={pathname} />}
        <Outlet />
      </main>
    </div>
  )
}
