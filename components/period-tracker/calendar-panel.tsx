'use client'

import { ChevronLeft, ChevronRight, Droplet } from 'lucide-react'
import { useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { describeNextPeriod, getPeriodRuns, getUpcomingPredictions } from '@/lib/cycle'
import {
  buildMonthGrid,
  formatDateShort,
  formatMonthTitle,
  listDateKeys,
  monthKeyOf,
} from '@/lib/dates'
import { CalendarDay } from './calendar-day'
import { useTracker } from './tracker-context'

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function CalendarPanel() {
  const { state, actions } = useTracker()
  const { today, selectedDate, viewMonth, periodDays } = state

  const days = useMemo(() => buildMonthGrid(viewMonth), [viewMonth])
  const predictions = useMemo(
    () => getUpcomingPredictions(getPeriodRuns(periodDays), today),
    [periodDays, today],
  )
  const predictedDays = useMemo(
    () => new Set(predictions.flatMap((period) => listDateKeys(period.start, period.end))),
    [predictions],
  )

  const selectedIsPeriod = periodDays.has(selectedDate)
  const monthTitle = formatMonthTitle(viewMonth)

  return (
    <section
      aria-labelledby="calendar-heading"
      className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-5 pb-4"
    >
      <header className="flex items-end justify-between gap-3 border-b-4 border-double border-border pb-4">
        <div className="min-w-0">
          <h1 id="calendar-heading" className="font-heading text-3xl text-foreground">
            {monthTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {describeNextPeriod(predictions, today)}
          </p>
        </div>
        <div className="flex shrink-0 items-center">
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Previous month"
            onClick={() => actions.shiftMonth(-1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Next month"
            onClick={() => actions.shiftMonth(1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </header>

      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-7 text-center text-sm uppercase tracking-wider text-muted-foreground">
          {WEEKDAY_LABELS.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
        <div role="group" aria-label={`${monthTitle} calendar`} className="grid grid-cols-7 gap-y-1">
          {days.map((dateKey) => (
            <CalendarDay
              key={dateKey}
              dateKey={dateKey}
              isInViewMonth={monthKeyOf(dateKey) === viewMonth}
              isToday={dateKey === today}
              isSelected={dateKey === selectedDate}
              isPeriod={periodDays.has(dateKey)}
              isPredicted={predictedDays.has(dateKey)}
              onSelect={actions.selectDate}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center gap-5 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="size-3 rounded-full bg-primary" />
          Period
        </span>
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="size-3 rounded-full border border-dashed border-primary"
          />
          Predicted
        </span>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Selected day</p>
          <p className="truncate font-heading text-lg text-foreground">
            {formatDateShort(selectedDate)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => actions.togglePeriodDay(selectedDate)}
          className="flex shrink-0 items-center gap-2 border border-foreground px-4 py-2 text-sm uppercase tracking-wider text-foreground outline-none transition-colors hover:bg-foreground hover:text-background focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Droplet aria-hidden="true" className="size-4" />
          {selectedIsPeriod ? 'Remove period' : 'Log period'}
        </button>
      </div>
    </section>
  )
}
