import { PageLink } from '@/shared/ui/page-link'
import { routes } from '@/shared/config'
import { Button } from '@/shared/ui/button'
import { ArrowLeft } from '@/shared/ui/pen-icons'
import { PaintedWash } from '@/shared/ui/paper-ink'
import { Compass } from './compass'

export function NotFoundPage() {
  return (
    <div className="lost-page">
      <div className="lost-number" aria-hidden="true">
        <PaintedWash />
        <span>4</span>
        <Compass />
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
