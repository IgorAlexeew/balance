import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/cn'

export function Spinner({ className, ...props }: ComponentProps<'svg'>) {
  return (
    <svg
      data-slot="spinner"
      viewBox="0 0 24 24"
      role="status"
      aria-label="Загрузка"
      className={cn('size-5', className)}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      {...props}
    >
      <path opacity=".3" strokeWidth="1.7" d="M12 2.7C25 2.6 24 21.3 12.5 21.4.2 21.6-.9 2.8 12 2.7Z" />
      <path
        className="loader-arc"
        strokeWidth="3"
        pathLength="1"
        d="M12 2.4C-.1 2.2-1 22 12.9 21.5 24 21 24.7 2.5 12 2.4Z"
      />
    </svg>
  )
}
