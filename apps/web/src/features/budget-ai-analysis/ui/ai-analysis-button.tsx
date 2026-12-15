import { lazy, Suspense, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { RotateCcw, Sparkles } from '@/shared/ui/pen-icons'
import { useAppConfig } from '@/entities/session'
import { transactionApi } from '@/entities/transaction'
import { formatMoney, monthTitle } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Spinner } from '@/shared/ui/spinner'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/ui/dialog'

const Markdown = lazy(() => import('react-markdown'))

function ReportDraft({ interrupted = false }: { interrupted?: boolean }) {
  return (
    <svg
      className="analysis-draft"
      aria-hidden="true"
      viewBox="0 -6 150 98"
      fill="none"
      stroke="#154973"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        filter="url(#brushwash)"
        fill="#d0edfa"
        stroke="none"
        d="M4 57C17 16 115 6 142 47s-41 41-89 38S-4 78 4 57Z"
      />
      <path fill="#fffdf8" d="M21 21Q19 13 30 12l71 1q8 1 7 11l1 45q0 8-7 8l-75 1q-7 0-7-8Z" />
      <path stroke="#b4d8e5" strokeWidth="1.6" d="m31 32 68 .3M30 49h68m-67 16 67-.7" />
      {interrupted ? (
        <g>
          <path stroke="#a02f53" d="M31 57L48 46 56 50M78 40l18-12" />
          <path fill="#ffda84" d="M65 39C53 41 45 68 65 70S89 38 65 39Z" />
          <path pathLength="1" className="draft-warning" strokeWidth="3.5" d="M67 47 66 56M66 62l-.1.5" />
        </g>
      ) : (
        <path
          className="draft-line"
          stroke="#a02f53"
          strokeWidth="3.5"
          pathLength="1"
          d="M31 57L51 44 70 50 96 28"
        />
      )}
      <g className="draft-pencil">
        <g transform="translate(96 28) rotate(50)">
          <path fill="#c6f2de" d="m0 0-6-12v-28q0-7 6-7 6 0 6 7l.3 28Z" />
          <path fill="#ffb5c8" d="M-6-35v-5q0-7 6-7 6 0 6 7v5Z" />
          <path fill="#ffe1ce" d="m0 0-6-12 6-3 6 3Z" />
          <path d="M0-29v10M-2-4h4" />
        </g>
      </g>
    </svg>
  )
}

function ReportProgress({ preparing = false }: { preparing?: boolean }) {
  return (
    <div className="analysis-progress" role="status" data-preparing={preparing}>
      <ReportDraft />
      <p>
        <Spinner aria-hidden="true" />{' '}
        {preparing ? 'Открываем отчёт…' : 'Разбираем покупки за месяц. Это займёт до минуты.'}
      </p>
    </div>
  )
}

function AnalysisText({ text }: { text: string }) {
  return (
    <article className="budget-insights" aria-label="Результаты анализа">
      <svg className="analysis-tick" viewBox="0 0 52 28" aria-hidden="true">
        <path pathLength="1" d="M37 5C29 1 11 2 6 10S12 25 25 25 48 20 47 12 30 1 18 5" />
        <path pathLength="1" d="M16 13q6 4 7 8Q28 11 40 3" />
      </svg>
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
  spent,
}: {
  month: string
  groupId: string | null
  disabled?: boolean
  spent: number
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
            <DialogDescription>
              <span className="analysis-period">
                {monthTitle(month)}{' '}
                <strong>
                  <span className="sr-only">Расходы </span>
                  {formatMoney(spent)}
                </strong>
              </span>
              В ответе могут быть неточности.
            </DialogDescription>
          </DialogHeader>
          {analysis.isPending ? (
            <ReportProgress />
          ) : analysis.data?.analysis.trim() ? (
            <Suspense fallback={<ReportProgress preparing />}>
              <AnalysisText text={analysis.data.analysis} />
            </Suspense>
          ) : (
            <div className="analysis-progress">
              <ReportDraft interrupted />
              <p role="alert">{analysis.error?.message ?? 'Не удалось получить анализ.'}</p>
              <Button variant="outline" onClick={() => analysis.mutate()}>
                <RotateCcw /> Повторить
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
