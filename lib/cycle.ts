import { addDays, diffDays, type DateKey } from '@/lib/dates'

const DEFAULT_CYCLE_LENGTH = 28
const DEFAULT_PERIOD_LENGTH = 5
const PLAUSIBLE_CYCLE_LENGTH = { min: 15, max: 60 }
const MAX_LOOKAHEAD_CYCLES = 24

export type PeriodRun = {
  start: DateKey
  end: DateKey
  length: number
}

export type PredictedPeriod = {
  start: DateKey
  end: DateKey
}

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

export function getPeriodRuns(periodDays: ReadonlySet<DateKey>): PeriodRun[] {
  const runs: PeriodRun[] = []
  for (const day of Array.from(periodDays).sort()) {
    const previous = runs[runs.length - 1]
    if (previous && diffDays(previous.end, day) === 1) {
      previous.end = day
      previous.length += 1
    } else {
      runs.push({ start: day, end: day, length: 1 })
    }
  }
  return runs
}

function getCycleStats(runs: PeriodRun[]) {
  const gaps = runs
    .slice(1)
    .map((run, index) => diffDays(runs[index].start, run.start))
    .filter((gap) => gap >= PLAUSIBLE_CYCLE_LENGTH.min && gap <= PLAUSIBLE_CYCLE_LENGTH.max)

  return {
    cycleLength: gaps.length ? Math.round(average(gaps)) : DEFAULT_CYCLE_LENGTH,
    periodLength: runs.length
      ? Math.round(average(runs.map((run) => run.length)))
      : DEFAULT_PERIOD_LENGTH,
  }
}

export function getUpcomingPredictions(
  runs: PeriodRun[],
  today: DateKey,
  count = 2,
): PredictedPeriod[] {
  const lastRun = runs[runs.length - 1]
  if (!lastRun) return []

  const { cycleLength, periodLength } = getCycleStats(runs)
  const predictions: PredictedPeriod[] = []

  for (
    let cycle = 1;
    cycle <= MAX_LOOKAHEAD_CYCLES && predictions.length < count;
    cycle++
  ) {
    const start = addDays(lastRun.start, cycle * cycleLength)
    const end = addDays(start, periodLength - 1)
    if (diffDays(today, end) >= 0) predictions.push({ start, end })
  }

  return predictions
}

export function describeNextPeriod(predictions: PredictedPeriod[], today: DateKey): string {
  const next = predictions[0]
  if (!next) return 'Log your period to see predictions'

  const daysUntilStart = diffDays(today, next.start)
  if (daysUntilStart > 0) {
    return `Next period in ${daysUntilStart} ${daysUntilStart === 1 ? 'day' : 'days'}`
  }
  return 'Period expected now'
}
