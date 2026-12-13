import { lazy, Suspense, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Sparkles } from '@/shared/ui/pen-icons'
import { useAppConfig } from '@/entities/session'
import { transactionApi } from '@/entities/transaction'
import { monthTitle } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Spinner } from '@/shared/ui/spinner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/ui/dialog'

const Markdown = lazy(() => import('react-markdown'))

function AnalysisText({ text }: { text: string }) {
  return (
    <article className="budget-insights" aria-label="Результаты анализа">
      <Markdown
        components={{
          h1: ({ children }) => <h3>{children}</h3>,
          h2: ({ children }) => <h3>{children}</h3>,
          h3: ({ children }) => <h4>{children}</h4>,
          // Сохраняем только текст ссылок, изображения из ответа модели не загружаем.
          a: ({ children }) => <span>{children}</span>,
          img: () => null,
        }}
      >
        {text}
      </Markdown>
    </article>
  )
}

export function AiAnalysisButton({
  month,
  groupId,
  disabled,
}: {
  month: string
  groupId: string | null
  disabled?: boolean
}) {
  const { data: config } = useAppConfig()
  const [open, setOpen] = useState(false)
  const analysis = useMutation({ mutationFn: () => transactionApi.analysis(month, groupId) })

  if (!config?.features.aiAnalysis) return null

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        aria-label="ИИ-анализ покупок"
        onClick={() => {
          if (!analysis.isPending) analysis.mutate()
          setOpen(true)
        }}
        disabled={disabled}
        title={disabled ? 'Сначала добавьте расходы' : 'ИИ-анализ покупок'}
      >
        <Sparkles />
        ИИ-анализ
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="budget-analysis sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>ИИ-анализ покупок</DialogTitle>
            <DialogDescription>{monthTitle(month)} · В ответе могут быть неточности.</DialogDescription>
          </DialogHeader>
          {analysis.isPending ? (
            <div className="analysis-progress" role="status">
              <Spinner aria-hidden="true" />
              <p>Разбираем покупки за месяц. Это займёт до минуты.</p>
            </div>
          ) : analysis.data?.analysis.trim() ? (
            <Suspense
              fallback={
                <div className="analysis-progress" role="status">
                  <Spinner />
                  Открываем отчёт…
                </div>
              }
            >
              <AnalysisText text={analysis.data.analysis} />
            </Suspense>
          ) : (
            <div className="analysis-progress">
              <p role="alert">{analysis.error?.message ?? 'Не удалось получить анализ.'}</p>
              <Button variant="outline" onClick={() => analysis.mutate()}>
                Повторить
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
