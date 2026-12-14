import { useCallback, useState, type MouseEvent } from 'react'

/** WebKit may focus the page when a button is clicked. Give a controlled
 * dialog the same return target for the mouse, touch and keyboard. */
export const dialogTriggerProps = {
  'aria-haspopup': 'dialog',
  onClickCapture({ currentTarget }: MouseEvent<HTMLButtonElement>) {
    currentTarget.focus({ preventScroll: true })
  },
} as const

/**
 * Состояние диалога «создать/редактировать». key меняется при каждом открытии —
 * передайте его в key диалога, чтобы форма инициализировалась заново.
 */
export function useDialogState<T>() {
  const [state, setState] = useState<{ open: boolean; target: T | null; key: number }>({
    open: false,
    target: null,
    key: 0,
  })
  const openWith = useCallback((target: T | null = null) => {
    setState((s) => ({ open: true, target, key: s.key + 1 }))
  }, [])
  const setOpen = useCallback((open: boolean) => setState((s) => ({ ...s, open })), [])
  return { ...state, openWith, setOpen }
}
