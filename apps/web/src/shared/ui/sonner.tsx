import { Toaster as Sonner, type ToasterProps } from 'sonner'
import { Bell, Check, X } from './pen-icons'
import { Spinner } from './spinner'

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
      containerAriaLabel="Уведомления"
      toastOptions={{ closeButtonAriaLabel: 'Закрыть уведомление', ...toastOptions }}
      icons={{
        success: <Check />,
        info: <Bell />,
        warning: <Attention />,
        error: <Attention />,
        loading: <Spinner />,
        close: <X />,
      }}
      {...props}
      theme="light"
    />
  )
}
