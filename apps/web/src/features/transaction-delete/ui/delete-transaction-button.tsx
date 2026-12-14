import { dialogTriggerProps } from '@/shared/lib/use-dialog-state'
import type { TransactionDTO } from '@balance/contracts'
import { Button } from '@/shared/ui/button'
import { Trash2 } from '@/shared/ui/pen-icons'
import { recordLabel } from './use-delete-transaction'

export function DeleteTransactionButton({
  transaction,
  disabled,
  onRequest,
}: {
  transaction: TransactionDTO
  disabled: boolean
  onRequest: (entry: TransactionDTO) => void
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="remove-entry"
      aria-label={'Удалить запись ' + recordLabel(transaction)}
      {...dialogTriggerProps}
      disabled={disabled}
      onClick={() => onRequest(transaction)}
    >
      <Trash2 className="size-3.5" />
    </Button>
  )
}
