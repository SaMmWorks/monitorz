import { formatDateLabel, fromDateKey, type DateKey } from '@/lib/dates'
import { cn } from '@/lib/utils'

type CalendarDayProps = {
  dateKey: DateKey
  isInViewMonth: boolean
  isToday: boolean
  isSelected: boolean
  isPeriod: boolean
  isPredicted: boolean
  onSelect: (dateKey: DateKey) => void
}

export function CalendarDay({
  dateKey,
  isInViewMonth,
  isToday,
  isSelected,
  isPeriod,
  isPredicted,
  onSelect,
}: CalendarDayProps) {
  const label = [
    formatDateLabel(dateKey),
    isPeriod && 'period day',
    !isPeriod && isPredicted && 'predicted period',
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isSelected}
      aria-current={isToday ? 'date' : undefined}
      onClick={() => onSelect(dateKey)}
      className={cn(
        'flex items-center justify-center py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        !isInViewMonth && 'opacity-40',
      )}
    >
      <span
        className={cn(
          'flex size-10 items-center justify-center rounded-full font-heading text-base',
          isPeriod
            ? 'bg-primary text-primary-foreground'
            : isPredicted
              ? 'border border-dashed border-primary text-primary'
              : 'text-foreground',
          isToday && 'font-bold underline underline-offset-4 decoration-1',
          isSelected && 'ring-1 ring-foreground ring-offset-2 ring-offset-background',
        )}
      >
        {fromDateKey(dateKey).getDate()}
      </span>
    </button>
  )
}
