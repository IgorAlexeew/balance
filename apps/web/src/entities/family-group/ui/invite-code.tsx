import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { animateUnlessReduced } from '@/shared/lib/motion'
import { InkText } from '@/shared/ui/ink-text'
import { Copy } from '@/shared/ui/pen-icons'
import { Button } from '@/shared/ui/button'

export function InviteLetter({ copied = false }: { copied?: boolean }) {
  return (
    <svg
      className="invite-letter"
      viewBox="0 0 158 114"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform="rotate(-6 80 55)">
        <path
          stroke="#7ab5cf"
          strokeWidth="1.8"
          d="M37 99l5-7m1 9 10-13m-4 14 9-11m-2 12 9-11m-3 12 10-13m-3 13 9-12m-2 13 10-14m-4 13 12-15m-4 15 11-14m-5 13 10-12m-3 12 8-11m-2 10 10-13m-4 12 8-11m-1 9 8-10"
        />
        <path
          fill="#1786bb"
          stroke="#104466"
          strokeWidth="3.3"
          d="M31 49q0-5.3 7-10.3L76 9q6.3-5.2 12.7-1L128 38.6q6.1 4.7 5.2 12.5L129 88 34 85Z"
        />
        <path fill="#104466" d="M34 47Q80 11 82 12q2.6.1 48 34.4L83 75Z" />
        <g transform="rotate(-5 80 55)">
          <path
            stroke="#104466"
            strokeWidth="3"
            fill="#fffdf8"
            d="M47 64q-3-10-3.1-40-.2-5 5.1-5L114 18q5 0 5 5l.8 49L51 75Z"
          />
          <path
            stroke="#92bfd1"
            strokeWidth="1.8"
            d="m51 44-.6-13M51 53l-.2-4M108 35l2-4m-2 9 5-10m-3 15 4-8"
          />
          <path
            fill="#fa648d"
            stroke="#b62957"
            strokeWidth="2.7"
            d="M82 61C77 57 60 46 61 36c1-11 16-11 21-1 5-10 21-8 20 4-.6 8.6-15.5 19.8-20 22Z"
          />
          <path d="M63 40Q82 59 100 40c-3.6 8.4-14 16.4-18 19Q66 47 63 40" fill="#df3968" />
          <path stroke="#b62957" strokeWidth="1.6" d="m84 54 7-12m0 7 5-9" />
          <path stroke="white" strokeWidth="3" d="M66 37q.7-5 5-5.3m4.7 1.5.1.1" />
          {copied && (
            <path
              className="letter-ink"
              pathLength="1"
              stroke="#fff9ee"
              strokeWidth="3.2"
              d="M82 55C73 49 65 42 66 37q3-11 16 3 12-13 15-2c1 6-10 14-15 17"
            />
          )}
        </g>
        <path
          fill="#63c6ef"
          stroke="#104466"
          strokeWidth="3.3"
          d="M31 45q10 6 48 27l9 .1q17-9 45.1-27l-.9 44q-.4 8.7-9 8.7l-81.8-.2q-10-.2-10.2-10Z"
        />
        <path
          stroke="#1785bd"
          strokeWidth="1.7"
          d="m48 67 2-4m1 9 4.1-7m-2 12 6-10m-3 13 7-11m42 2 4-7m-1 13 10-17m-3 18q6-10 9-18"
        />
        <path
          fill="#289ed4"
          d="M33 87l.7-15.3L62 62l12.5 9.5L46 94q-13 2-13-7M130.8 65 127 92q-16-9-33-23l10-6Z"
        />
        <path
          fill="#8bdaf6"
          stroke="#104466"
          strokeWidth="3"
          d="M34 94q17.5-14.5 44.6-29 5.4-2.9 11.6.9L130 93c-1.6 3.4-4.1 5.1-10 5.1q-36 1.1-78-.2-5.6 0-8-3.9Z"
        />
        <path
          stroke="#249bd0"
          strokeWidth="1.7"
          d="m93 94.7 8-13m-2 13 6.4-10.5m-.7 10.1 5.6-8.1m.8 8.3 3.8-5.8m2.8 5.9 2-3"
        />
        <path stroke="#f4fcff" strokeWidth="3.1" d="m38 54 9 5M63 79q15-9.5 18-10.5m-28 17 4-2.6" />
      </g>
      <path d="m10 46 13-1.3M3 58q7.8-1 19-1m-8 11 8-.4" stroke="#389dcb" strokeWidth="3.6" />
    </svg>
  )
}

export function InviteCode({ code, action }: { code: string; action?: ReactNode }) {
  const seed = useId()
  const ticket = useRef<HTMLDivElement>(null)
  const previous = useRef(code)
  const [copiedCode, setCopiedCode] = useState<{ value: string }>()
  const copied = copiedCode?.value === code

  useLayoutEffect(() => {
    if (previous.current === code) return
    previous.current = code
    const edge = ticket.current?.querySelector('.ticket-ink')
    if (!edge) return
    const writing = animateUnlessReduced(
      edge,
      {
        strokeDasharray: ['1.03 2', '1.03 2'],
        strokeDashoffset: [1.05, 0],
        stroke: ['#1772a5', '#74b7d0'],
      },
      { duration: 285, easing: 'cubic-bezier(.15,.55,.3,1)' },
    )
    return () => writing?.cancel()
  }, [code])

  useEffect(() => {
    if (!copiedCode) return
    const reset = window.setTimeout(() => setCopiedCode(undefined), 2000)
    return () => window.clearTimeout(reset)
  }, [copiedCode])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode({ value: code })
      toast.success('Код скопирован', { id: 'copied-' + seed })
    } catch {
      setCopiedCode(undefined)
      toast.error('Не удалось скопировать. Выделите код вручную.')
    }
  }

  return (
    <section className="family-invite">
      <div className="postal-mark" aria-hidden="true">
        <svg className="post-trail" viewBox="0 0 386 120" fill="none" strokeLinecap="round">
          <path
            stroke="#86bcd5"
            strokeWidth="2.1"
            strokeDasharray="5 6"
            d="M8 87Q42 89 73 59C101 28 59 12 53 38 47 64 68 86 122 67"
          />
          <path
            className="post-ink"
            pathLength="1"
            stroke="#1b80ae"
            strokeWidth="2.4"
            d="M8 87Q42 89 73 59C101 28 59 12 53 38 47 64 68 86 122 67"
          />
          <path stroke="#d76584" strokeWidth="3" d="M274 44l9-10m-3 20 15-3m-14 14 8 3" />
        </svg>
        <InviteLetter copied={copied} />
      </div>
      <h3>Код приглашения</h3>
      <p>Отправьте код близким, чтобы они вступили в группу.</p>
      <div className="family-code" data-copied={copied || undefined} ref={ticket}>
        <svg className="ticket-rule" aria-hidden="true" viewBox="0 0 324 64" preserveAspectRatio="none">
          <path
            fill="url(#add-hatch)"
            d="M2 57q30-8 71-9l-7-2 137-3-7 4 36-2-2 7 11 2-17 4-124 3 6-2-96 2 4-2Z"
          />
          <path
            className="ticket-ink"
            pathLength="1"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
            d="M5 57Q45 57 118 55.5L224 54m-23 4 34-1"
          />
        </svg>
        <code>
          <InkText>{code}</InkText>
        </code>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => void copy()}
          aria-label="Скопировать код приглашения"
          title="Скопировать код приглашения"
        >
          <Copy className="copy-stamp">
            <path className="copy-check" d="M3 12Q6 14 9 18Q15 11 21 5" pathLength="1" strokeWidth="3.3" />
          </Copy>
        </Button>
      </div>
      {action}
    </section>
  )
}
