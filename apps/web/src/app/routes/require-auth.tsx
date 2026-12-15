import { useState } from 'react'
import { CoverContext, findCover, findCoverStyle } from '@/shared/lib/cover'
import { BrandMark } from '@/shared/ui/brand-mark'
import { PaperEdges } from '@/shared/ui/paper-edge'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useViewer } from '@/entities/session'
import { routes } from '@/shared/config'
import { Button } from '@/shared/ui/button'
import { RotateCcw } from '@/shared/ui/pen-icons'

export function SplashScreen() {
  return (
    <main className="turning-page" role="status">
      <BrandMark />
      <p>Открываем Баланс…</p>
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
        <PaperEdges page="error" />
        <BrandMark />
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

function useCoverChoice<T extends { id: string }>(key: string, resolve: (id: string | null) => T) {
  const [value, setValue] = useState(() => {
    try {
      return resolve(localStorage.getItem(key))
    } catch {
      return resolve(null)
    }
  })
  function select(next: T) {
    setValue(next)
    try {
      localStorage.setItem(key, next.id)
    } catch {
      // Private browsing may allow the drawing only for this visit.
    }
  }

  return [value, select] as const
}

/** The original per-reader key still identifies the people, independently of the drawing style. */
function PersonalNotebook({ owner }: { owner: string }) {
  const [cover, select] = useCoverChoice('balance:cover:' + owner, findCover)
  const [style, selectStyle] = useCoverChoice('balance:cover-style:' + owner, findCoverStyle)
  return (
    <CoverContext.Provider value={{ cover, select, style, selectStyle }}>
      <Outlet />
    </CoverContext.Provider>
  )
}
