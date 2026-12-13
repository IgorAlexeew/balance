import { type ReactNode, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/shared/ui/button'
import { PaperSurface } from '@/shared/ui/paper-surface'
import { Check, Copy } from '@/shared/ui/pen-icons'

export function InviteCode({ code, action }: { code: string; action?: ReactNode }) {
  const [copiedCode, setCopiedCode] = useState<string>()
  useEffect(() => {
    if (!copiedCode) return
    const reset = window.setTimeout(() => setCopiedCode(undefined), 2000)
    return () => window.clearTimeout(reset)
  }, [copiedCode])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(code)
      toast.success('Код скопирован')
    } catch {
      toast.error('Не удалось скопировать. Выделите код вручную.')
    }
  }

  return (
    <section className="family-invite">
      <PaperSurface seed={code} hover={false} />
      <svg className="mail-edges" aria-hidden="true" viewBox="0 0 400 74" fill="none" strokeLinecap="round">
        <path stroke="#aacfdc" strokeWidth="1.7" d="M7 9Q32 24 78 47L114 66M391 10Q355 33 290 63" />
        <path stroke="#9bd1e7" strokeWidth="1.15" d="M8 14l60 31M382 19l-59 32" />
        <path
          fill="#f3a5b1"
          d="m19 37 7 4-5 17-8-4ZM51 53l7 4-3 15-8-4ZM346 54l-7 4 5 15 7-4ZM379 37l-7 4 5 16 8-4Z"
        />
        <path fill="#80c2dd" d="m34 45 8 4-5 16-8-4ZM362 46l-7 4 5 15 7-4Z" />
      </svg>
      <img className="invite-letter" src="/notebook/invite.webp" alt="" width="500" height="362" />
      <h3>Код приглашения</h3>
      <p>Поделитесь им с близкими, чтобы они вступили в группу.</p>
      <div className="family-code">
        <PaperSurface seed={'code-' + code} hover={false} />
        <code>{code}</code>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => void copy()}
          aria-label="Скопировать код приглашения"
          title="Скопировать код приглашения"
        >
          {copiedCode === code ? <Check className="text-emerald-700" /> : <Copy />}
        </Button>
      </div>
      {action}
    </section>
  )
}
