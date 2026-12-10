'use client'

import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react'
import { addDays, monthKeyOf, shiftMonthKey, toDateKey, type DateKey } from '@/lib/dates'
import type { MoodId } from '@/lib/moods'

const SEEDED_PERIOD_STARTS_DAYS_AGO = [64, 36, 8]
const SEEDED_PERIOD_LENGTH = 5

type TrackerState = {
  today: DateKey
  selectedDate: DateKey
  viewMonth: string
  periodDays: ReadonlySet<DateKey>
  mood: MoodId | null
}

type TrackerAction =
  | { type: 'selectDate'; date: DateKey }
  | { type: 'shiftMonth'; delta: number }
  | { type: 'togglePeriodDay'; date: DateKey }
  | { type: 'setMood'; mood: MoodId | null }

export type TrackerActions = {
  selectDate: (date: DateKey) => void
  shiftMonth: (delta: number) => void
  togglePeriodDay: (date: DateKey) => void
  setMood: (mood: MoodId | null) => void
}

type TrackerContextValue = {
  state: TrackerState
  actions: TrackerActions
}

const TrackerContext = createContext<TrackerContextValue | null>(null)

function createInitialState(): TrackerState {
  const today = toDateKey(new Date())
  const periodDays = new Set<DateKey>()

  for (const daysAgo of SEEDED_PERIOD_STARTS_DAYS_AGO) {
    const start = addDays(today, -daysAgo)
    for (let offset = 0; offset < SEEDED_PERIOD_LENGTH; offset++) {
      periodDays.add(addDays(start, offset))
    }
  }

  return {
    today,
    selectedDate: today,
    viewMonth: monthKeyOf(today),
    periodDays,
    mood: null,
  }
}

function trackerReducer(state: TrackerState, action: TrackerAction): TrackerState {
  switch (action.type) {
    case 'selectDate':
      return { ...state, selectedDate: action.date, viewMonth: monthKeyOf(action.date) }
    case 'shiftMonth':
      return { ...state, viewMonth: shiftMonthKey(state.viewMonth, action.delta) }
    case 'togglePeriodDay': {
      const periodDays = new Set(state.periodDays)
      if (periodDays.has(action.date)) {
        periodDays.delete(action.date)
      } else {
        periodDays.add(action.date)
      }
      return { ...state, periodDays }
    }
    case 'setMood':
      return { ...state, mood: action.mood }
  }
}

export function TrackerProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(trackerReducer, undefined, createInitialState)

  const actions = useMemo<TrackerActions>(
    () => ({
      selectDate: (date) => dispatch({ type: 'selectDate', date }),
      shiftMonth: (delta) => dispatch({ type: 'shiftMonth', delta }),
      togglePeriodDay: (date) => dispatch({ type: 'togglePeriodDay', date }),
      setMood: (mood) => dispatch({ type: 'setMood', mood }),
    }),
    [],
  )

  const value = useMemo(() => ({ state, actions }), [state, actions])

  return <TrackerContext.Provider value={value}>{children}</TrackerContext.Provider>
}

export function useTracker(): TrackerContextValue {
  const context = useContext(TrackerContext)
  if (!context) {
    throw new Error('useTracker must be used within TrackerProvider')
  }
  return context
}
