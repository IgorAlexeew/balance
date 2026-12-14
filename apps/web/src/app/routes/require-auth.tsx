import { useState } from 'react'
import { CoverContext, couple, findCover, type Cover } from '@/shared/lib/cover'
import { Characters, PaperCorners } from '@/shared/ui/notebook'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useViewer } from '@/entities/session'
import { routes } from '@/shared/config'
import { Button } from '@/shared/ui/button'
import { RotateCcw } from '@/shared/ui/pen-icons'

export function SplashScreen() {
  return (
    <main className="turning-page" role="status">
      <Characters />
      <p>Открываем блокнот…</p>
      <svg viewBox="0 0 236 20" fill="none" strokeLinecap="round" aria-hidden="true">
        <path pathLength="1" stroke="#f1748c" strokeWidth="5.7" d="M6 13Q74 2 157 7T230 10" />
        <path pathLength="1" stroke="#f8a5be" strokeWidth="1.8" d="M22 16Q116 4 216 15" />
      </svg>
    </main>
  )
}

function PageFailure({
  title,
  hint,
  retry,
  pending = false,
}: {
  title: string
  hint: string
  retry: () => void
  pending?: boolean
}) {
  return (
    <main className="entrance">
      <section className="error-leaf" role="alert">
        <PaperCorners />
        <Characters />
        <h1>{title}</h1>
        <p>{hint}</p>
        <Button variant="outline" onClick={retry} disabled={pending}>
          <RotateCcw />
          {pending ? 'Проверяем…' : 'Повторить'}
        </Button>
      </section>
    </main>
  )
}

/** Keep stack traces out of the notebook when a route or its lazy chunk fails. */
export function RouteFailure() {
  return (
    <PageFailure
      title="Не удалось открыть страницу"
      hint="Попробуйте загрузить её ещё раз."
      retry={() => window.location.reload()}
    />
  )
}

export function RequireAuth() {
  const { data: viewer, isPending, isError, isFetching, refetch } = useViewer()
  const { pathname, search, hash } = useLocation()
  if (isPending) return <SplashScreen />
  if (isError)
    return (
      <PageFailure
        title="Сервер недоступен"
        hint="Проверьте соединение и попробуйте ещё раз."
        retry={() => void refetch()}
        pending={isFetching}
      />
    )
  if (!viewer) return <Navigate to={routes.login} replace state={{ from: { pathname, search, hash } }} />
  return <PersonalNotebook key={viewer.id} owner={viewer.id} />
}

/** Only an authenticated reader's pages carry their personal drawing. */
function PersonalNotebook({ owner }: { owner: string }) {
  const key = 'balance:cover:' + owner
  const [cover, setCover] = useState(() => {
    try {
      return findCover(localStorage.getItem(key))
    } catch {
      return couple
    }
  })
  function select(next: Cover) {
    setCover(next)
    try {
      localStorage.setItem(key, next.id)
    } catch {
      // Private browsing may allow the drawing only for this visit.
    }
  }

  return (
    <CoverContext.Provider value={{ cover, select }}>
      <Outlet />
    </CoverContext.Provider>
  )
}
