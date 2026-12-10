export type DateKey = string

const MS_PER_DAY = 86_400_000

const pad2 = (value: number) => String(value).padStart(2, '0')

export function toDateKey(date: Date): DateKey {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function fromDateKey(key: DateKey): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(key: DateKey, amount: number): DateKey {
  const date = fromDateKey(key)
  date.setDate(date.getDate() + amount)
  return toDateKey(date)
}

function utcDayNumber(key: DateKey): number {
  const [year, month, day] = key.split('-').map(Number)
  return Date.UTC(year, month - 1, day) / MS_PER_DAY
}

export function diffDays(from: DateKey, to: DateKey): number {
  return utcDayNumber(to) - utcDayNumber(from)
}

export function listDateKeys(start: DateKey, end: DateKey): DateKey[] {
  const length = Math.max(diffDays(start, end) + 1, 0)
  return Array.from({ length }, (_, index) => addDays(start, index))
}

export function monthKeyOf(key: DateKey): string {
  return key.slice(0, 7)
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [year, month] = monthKey.split('-').map(Number)
  const shifted = new Date(year, month - 1 + delta, 1)
  return `${shifted.getFullYear()}-${pad2(shifted.getMonth() + 1)}`
}

export function buildMonthGrid(monthKey: string): DateKey[] {
  const firstOfMonth = `${monthKey}-01`
  const [year, month] = monthKey.split('-').map(Number)
  const daysInMonth = new Date(year, month, 0).getDate()
  const leadingDays = fromDateKey(firstOfMonth).getDay()
  const cellCount = Math.ceil((leadingDays + daysInMonth) / 7) * 7
  const gridStart = addDays(firstOfMonth, -leadingDays)
  return Array.from({ length: cellCount }, (_, index) => addDays(gridStart, index))
}

export function formatMonthTitle(monthKey: string): string {
  return fromDateKey(`${monthKey}-01`).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
}

export function formatDateShort(key: DateKey): string {
  return fromDateKey(key).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

export function formatDateLabel(key: DateKey): string {
  return fromDateKey(key).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}
