'use client'

import { useSyncExternalStore } from 'react'
import { CalendarPanel } from './calendar-panel'
import { MoodPanel } from './mood-panel'
import { TrackerProvider } from './tracker-context'

function subscribe() {
  return () => {}
}

export function PeriodTracker() {
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )

  if (!isClient) {
    return <div aria-hidden="true" className="mx-auto h-dvh max-w-md bg-background" />
  }

  return (
    <TrackerProvider>
      <main className="mx-auto flex h-dvh max-w-md flex-col overflow-hidden bg-background pt-[env(safe-area-inset-top)] md:border-x md:border-border">
        <CalendarPanel />
        <MoodPanel />
      </main>
    </TrackerProvider>
  )
}
