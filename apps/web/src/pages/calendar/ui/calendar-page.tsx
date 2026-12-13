import { useSearchParams } from 'react-router'
import { format, isValid, parseISO } from 'date-fns'
import type { CalendarEventDTO } from '@balance/contracts'
import { useActiveGroup } from '@/entities/family-group'
import { EventDialog } from '@/features/event-edit'
import { CalendarMonth } from '@/widgets/calendar-month'
import { useDialogState } from '@/shared/lib/use-dialog-state'
import { PageHeading } from '@/shared/ui/notebook'
import { Button } from '@/shared/ui/button'
import { Plus } from '@/shared/ui/pen-icons'

export function CalendarPage() {
  const { groupId, group } = useActiveGroup()
  const [params, setParams] = useSearchParams()
  const day = params.get('day') ?? ''
  const parsed = parseISO(day)
  const anchor =
    /^\d{4}-\d{2}-\d{2}$/.test(day) && isValid(parsed) && parsed.getFullYear() > 0 ? parsed : new Date()
  const dialog = useDialogState<CalendarEventDTO>()
  const selectDay = (date: Date) => {
    const next = new URLSearchParams(params)
    next.set('day', format(date, 'yyyy-MM-dd'))
    setParams(next, { replace: true, preventScrollReset: true })
  }

  return (
    <div className="calendar-book">
      <PageHeading
        title="Календарь"
        scope={group ? 'События группы «' + group.name + '»' : groupId ? 'События группы' : 'Личные события'}
      >
        <Button onClick={() => dialog.openWith()} aria-label="Добавить событие">
          <Plus /> <span>Событие</span>
        </Button>
      </PageHeading>

      <CalendarMonth anchor={anchor} groupId={groupId} onSelect={selectDay} onEventClick={dialog.openWith} />

      <EventDialog
        key={dialog.key}
        open={dialog.open}
        onOpenChange={dialog.setOpen}
        event={dialog.target}
        defaultDate={anchor}
      />
    </div>
  )
}
