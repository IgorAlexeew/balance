import type { ReactNode } from 'react'
import { RefreshCw } from './pen-icons'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './alert-dialog'

function CautionMark() {
  return (
    <svg
      className="caution-mark"
      viewBox="0 0 46 42"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path fill="#ffe5ab" d="M3 32 19 5q6-7 11 2l13 24q3 8-7 8H9q-10 0-6-7" />
      <path stroke="#ecad4c" strokeWidth="1.45" d="m8 34 8-13m-4 14 5-9m-1 9 2-4m13 4 4-6m0 7 3-4" />
      <path
        stroke="#9e5533"
        strokeWidth="2.1"
        d="M3 31Q9 20 19 5c2-3 6-4 9 0q9 15 15 28 2 6-7 6L9 38q-9 0-6-7Z"
      />
      <path
        className="warning-ink"
        pathLength="1"
        stroke="#8c3d2c"
        strokeWidth="4"
        d="M24 13 22.8 23M22.4 29v.7"
      />
    </svg>
  )
}

/** Подтверждение опасного действия */
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel = 'Удалить',
  destructive = true,
  onConfirm,
  open,
  onOpenChange,
  onCloseAutoFocus,
}: {
  trigger?: ReactNode
  title: string
  description: ReactNode
  confirmLabel?: string
  destructive?: boolean
  onConfirm: () => void
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onCloseAutoFocus?: (event: Event) => void
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      {trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
      <AlertDialogContent {...(onCloseAutoFocus && { onCloseAutoFocus })}>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {destructive ? <CautionMark /> : <RefreshCw />}
            <span>{title}</span>
          </AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Отмена</AlertDialogCancel>
          <AlertDialogAction variant={destructive ? 'destructive' : 'default'} onClick={onConfirm}>
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
