import { PaperEdges, type PaperPage } from '@/shared/ui/paper-edge'
import { BrushLabel, PaperSurface } from '@/shared/ui/paper-surface'
import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { animateUnlessReduced, captureMotion } from '@/shared/lib/motion'
import { useMediaQuery } from '@/shared/lib/use-media-query'
import {
  ArrowLeft,
  CalendarDays,
  DrawnCross,
  Sun,
  ListTodo,
  Mail,
  Users,
  Wallet,
} from '@/shared/ui/pen-icons'
import { Link, NavLink, Outlet, useLocation, useNavigation } from 'react-router'
import { useNewNotificationsToaster } from '@/features/notifications'
import { GroupSwitcher, GroupOptions, GroupButton } from '@/features/switch-group'
import { useSyncTimezone } from '@/features/sync-timezone'
import { Brand, CornerStroke, MenuMark } from '@/shared/ui/notebook'
import { dismissReceipts } from '@/shared/ui/sonner'
import { routes } from '@/shared/config'
import { Profile, ProfileButton, ProfileMenu } from './profile-menu'
import { PageTurn } from './page-turn'
import { useReadingBar } from './use-reading-bar'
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
  {
    to: routes.mail,
    label: 'Почта',
    icon: Mail,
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

const chapter: Record<string, PaperPage> = {
  [routes.tasks]: 'tasks',
  [routes.calendar]: 'calendar',
  [routes.budget]: 'budget',
  [routes.family]: 'family',
  [routes.mail]: 'mail',
}
function returnToCover(event: React.MouseEvent<HTMLAnchorElement>) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  event.preventDefault()
  window.scrollTo({
    top: 0,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}

function Sections({ navigate }: { navigate?: () => void }) {
  const { pathname } = useLocation()
  const turn = useMediaQuery(captureMotion)
  return (
    <nav aria-label="Основная навигация">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end
          viewTransition={turn && to !== pathname}
          onClick={(event) => {
            if (to === routes.dashboard && pathname === to) returnToCover(event)
            navigate?.()
          }}
        >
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
  // Remember which index was visible when the reader opened the pocket.
  // Scrolling underneath a short menu must not change its contents.
  const [showIndex, setShowIndex] = useState(false)
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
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
          const atCover = trigger.current?.closest('header')?.querySelector('nav[inert]')
          setShowIndex(Boolean(atCover))
          setOpen(true)
        } else close()
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          ref={trigger}
          className="pocket-trigger"
          aria-label="Меню блокнота"
          data-unread={unread > 0 && !open}
        >
          <CornerStroke />
          {open ? <DrawnCross /> : <MenuMark />}
        </button>
      </PopoverTrigger>
      <PopoverContent
        className={'pocket-sheet ' + panelClass[page]}
        align="end"
        collisionPadding={10}
        aria-label={page === 'sections' && !showIndex ? 'Профиль и настройки' : titles[page]}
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
              {showIndex && <Sections navigate={close} />}
              <div className="tools">
                <ProfileButton named data-page="profile" onClick={() => show('profile')} />
                <GroupButton inMenu data-page="groups" onClick={() => show('groups')} />
                <BellButton data-page="notices" unread={unread} onClick={() => show('notices')}>
                  <BrushLabel>Уведомления</BrushLabel>
                </BellButton>
              </div>
            </>
          ) : (
            <>
              <button type="button" className="pocket-back" onClick={() => show('sections')}>
                <ArrowLeft />
                <BrushLabel>К меню</BrushLabel>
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
  const header = useReadingBar(compact)
  useEffect(dismissReceipts, [pathname])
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
        {!compact && (
          <Link
            to={routes.dashboard}
            viewTransition={turn && pathname !== routes.dashboard}
            aria-label="Баланс, сегодня"
            onClick={pathname === routes.dashboard ? returnToCover : undefined}
          >
            <Brand />
          </Link>
        )}
        <Sections key={compact && pathname === routes.dashboard ? 'cover' : 'chapters'} />
        {compact ? <PocketMenu key={pathname} notifications={notifications} paper={paper} /> : tools}
      </header>
      <main id="content" tabIndex={-1} className={pathname === routes.dashboard ? 'spread' : 'page-paper'}>
        {pathname !== routes.dashboard && <PaperEdges key={pathname} page={chapter[pathname] ?? 'lost'} />}
        <Outlet />
      </main>
    </div>
  )
}
