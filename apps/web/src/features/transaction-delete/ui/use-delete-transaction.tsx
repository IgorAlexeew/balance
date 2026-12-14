import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { TransactionDTO } from '@balance/contracts'
import { invalidateBudget, transactionApi } from '@/entities/transaction'
import { fmtDayMonth, formatMoney } from '@/shared/lib/format'
import { useDialogState } from '@/shared/lib/use-dialog-state'
import { ConfirmDialog } from '@/shared/ui/confirm-dialog'

export function recordLabel(entry: TransactionDTO) {
  return `«${entry.category}» на ${formatMoney(entry.amount)} за ${fmtDayMonth(entry.date)} ${entry.date.slice(0, 4)}`
}

// Один диалог подтверждения и одна мутация на весь журнал.
export function useDeleteTransaction(onRemoved: (entry: TransactionDTO) => void) {
  const queryClient = useQueryClient()
  const dialog = useDialogState<TransactionDTO>()
  const remove = useMutation({
    mutationFn: (entry: TransactionDTO) => transactionApi.remove(entry.id),
    onSuccess: (_, entry) => {
      toast.success('Запись удалена')
      onRemoved(entry)
      invalidateBudget(queryClient)
    },
    onError: (e: Error) => toast.error(e.message),
  })
  const entry = dialog.target
  return {
    request: dialog.openWith,
    pendingId: remove.isPending ? remove.variables.id : undefined,
    confirmation: entry && (
      <ConfirmDialog
        open={dialog.open}
        onOpenChange={dialog.setOpen}
        title="Удалить запись?"
        description={`Запись ${recordLabel(entry)} будет удалена безвозвратно.`}
        onConfirm={() => remove.mutate(entry)}
      />
    ),
  }
}
