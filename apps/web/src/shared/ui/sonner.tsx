import { Toaster as Sonner, toast, type ToasterProps } from 'sonner'
import { Bell, DrawnCross } from './pen-icons'
import { Spinner } from './spinner'

/** Leave errors, reminders and anything awaiting a decision in place. */
export function dismissReceipts() {
  for (const note of toast.getToasts()) {
    if (
      'type' in note &&
      note.type === 'success' &&
      !note.action &&
      !note.cancel &&
      note.dismissible !== false
    )
      toast.dismiss(note.id)
  }
}

function ReceiptCheck() {
  return (
    <svg viewBox="0 0 28 28" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 19q8 6 17-2" stroke="#52b590" strokeWidth="1.75" />
      <path
        className="toast-check"
        d="M4 13q3 2 6.7 6.6Q17.5 10 24 6"
        stroke="currentColor"
        strokeWidth="3.85"
      />
    </svg>
  )
}

function Attention() {
  return (
    <svg
      className="toast-attention"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="3.3"
      aria-hidden="true"
    >
      <path d="m13 3.2-1.6 10m-.7 5.2v.65" />
    </svg>
  )
}

export function Toaster({ toastOptions, ...props }: ToasterProps) {
  return (
    <Sonner
      swipeDirections={['left', 'right', 'top', 'bottom']}
      containerAriaLabel="Уведомления"
      toastOptions={{ closeButtonAriaLabel: 'Закрыть уведомление', ...toastOptions }}
      icons={{
        success: <ReceiptCheck />,
        info: <Bell />,
        warning: <Attention />,
        error: <Attention />,
        loading: <Spinner />,
        close: <DrawnCross />,
      }}
      {...props}
      theme="light"
    />
  )
}
