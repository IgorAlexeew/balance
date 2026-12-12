import { PaperInk } from '@/shared/ui/paper-ink'
import { BrushLabel } from '@/shared/ui/paper-surface'
import { useState, useEffect, useRef } from 'react'
import { CalendarDays, Sun, ListTodo, LogOut, Users, Wallet } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useViewer } from '@/entities/session'
import { useLogout } from '@/features/auth'
import { useNewNotificationsToaster } from '@/features/notifications'
import { GroupSwitcher } from '@/features/switch-group'
import { useSyncTimezone } from '@/features/sync-timezone'
import { ThemeToggle } from '@/features/toggle-theme'
import { Brand } from '@/shared/ui/notebook'
import { routes } from '@/shared/config'
import { initials } from '@/shared/lib/format'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import { NotificationsBell } from './notifications-bell'

const NAV_ITEMS = [
  { to: routes.dashboard, label: 'Сегодня', icon: Sun },
  { to: routes.tasks, label: 'Задачи', icon: ListTodo },
  { to: routes.budget, label: 'Бюджет', icon: Wallet },
  { to: routes.calendar, label: 'Календарь', icon: CalendarDays },
  { to: routes.family, label: 'Семья', icon: Users },
]

const inks = { paper: 'Белая бумага', pastel: 'Светлая', bright: 'Насыщенная', deep: 'Тёмная' }
type Ink = keyof typeof inks
function UserMenu({ ink, select }: { ink: Ink; select: (ink: Ink) => void }) {
  const { data: user } = useViewer()
  const logout = useLogout()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Меню пользователя"
        >
          <Avatar className="size-9 border">
            {user?.image ? <AvatarImage src={user.image} alt="" /> : null}
            <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
              {initials(user?.name)}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="truncate font-semibold">{user?.name ?? 'Пользователь'}</div>
          {user?.email && (
            <div className="truncate text-xs font-normal text-muted-foreground">{user.email}</div>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <fieldset className="palette-choices">
          <legend>Карточки · {inks[ink]}</legend>
          <div>
            {(Object.keys(inks) as Ink[]).map((value) => (
              <button
                type="button"
                key={value}
                data-ink={value}
                aria-label={inks[value]}
                title={inks[value]}
                aria-pressed={ink === value}
                onClick={() => select(value)}
              />
            ))}
          </div>
        </fieldset>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => logout.mutate()} disabled={logout.isPending}>
          <LogOut className="size-4" />
          Выйти
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Каркас приложения: навигация, шапка и фоновая синхронизация */
export function AppLayout() {
  useNewNotificationsToaster()
  useSyncTimezone()

  const [ink, setInk] = useState<Ink>(() => {
    const saved = localStorage.getItem('balance:ink:paper-v2')
    return saved && Object.hasOwn(inks, saved) ? (saved as Ink) : 'paper'
  })
  const { pathname } = useLocation()
  const header = useRef<HTMLElement>(null)
  useEffect(() => {
    const bar = header.current
    if (!bar) return
    window.scrollTo({ top: 0, behavior: 'instant' })
    let anchor = 0
    const update = () => {
      const y = Math.max(0, window.scrollY)
      if (y > 30 && Math.abs(y - anchor) < 14) return
      const end = y + window.innerHeight >= document.documentElement.scrollHeight - 4
      bar.toggleAttribute('data-tucked', y > 106 && y > anchor && !end)
      bar.toggleAttribute('data-raised', y > 30)
      anchor = y
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [pathname])
  return (
    <div className="notebook" data-ink={ink}>
      <PaperInk />
      <a className="skip" href="#content">
        Перейти к содержимому
      </a>
      <header ref={header} className="topline">
        <Link to={routes.dashboard} aria-label="Баланс, сегодня">
          <Brand />
        </Link>
        <nav aria-label="Основная навигация">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end>
              <item.icon />
              <BrushLabel>{item.label}</BrushLabel>
            </NavLink>
          ))}
        </nav>
        <div className="tools">
          <GroupSwitcher />
          <ThemeToggle />
          <NotificationsBell />
          <UserMenu
            ink={ink}
            select={(value) => {
              setInk(value)
              localStorage.setItem('balance:ink:paper-v2', value)
            }}
          />
        </div>
      </header>
      <main id="content" className={pathname === routes.dashboard ? 'spread' : 'page-paper'}>
        <Outlet />
      </main>
    </div>
  )
}
