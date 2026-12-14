import { PageLink } from '@/shared/ui/page-link'
import { routes } from '@/shared/config'
import { Button } from '@/shared/ui/button'
import { ArrowLeft } from '@/shared/ui/pen-icons'
import { PaintedWash } from '@/shared/ui/paper-ink'

export function NotFoundPage() {
  return (
    <div className="lost-page">
      <div className="lost-number" aria-hidden="true">
        <PaintedWash />
        <span>4</span>
        <img src="/notebook/orb-v7.webp" width="454" height="578" alt="" />
        <span>4</span>
      </div>
      <h1>
        <span className="sr-only">Ошибка 404. </span>Страница не найдена
      </h1>
      <Button asChild size="lg">
        <PageLink to={routes.dashboard}>
          <ArrowLeft />К планам на сегодня
        </PageLink>
      </Button>
    </div>
  )
}
