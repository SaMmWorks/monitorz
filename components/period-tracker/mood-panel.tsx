'use client'

import { MOODS } from '@/lib/moods'
import { cn } from '@/lib/utils'
import { useTracker } from './tracker-context'

export function MoodPanel() {
  const { state, actions } = useTracker()
  const selectedMood = MOODS.find((mood) => mood.id === state.mood)

  return (
    <section
      aria-labelledby="mood-heading"
      className="shrink-0 border-t border-border px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <h2
        id="mood-heading"
        className="text-center text-sm uppercase tracking-[0.2em] text-muted-foreground"
      >
        How are you feeling?
      </h2>

      <div className="flex h-20 flex-col items-center justify-center gap-0.5" aria-live="polite">
        {selectedMood ? (
          <>
            <span aria-hidden="true" className="text-6xl leading-none">
              {selectedMood.emoji}
            </span>
            <p className="font-heading text-lg italic text-foreground">{selectedMood.label}</p>
          </>
        ) : (
          <p className="font-heading text-lg italic text-muted-foreground">Choose a mood below</p>
        )}
      </div>

      <ul aria-label="Mood options" className="grid grid-cols-5 gap-2">
        {MOODS.map((mood) => {
          const isSelected = state.mood === mood.id
          return (
            <li key={mood.id}>
              <button
                type="button"
                aria-label={mood.label}
                aria-pressed={isSelected}
                onClick={() => actions.setMood(isSelected ? null : mood.id)}
                className={cn(
                  'flex h-14 w-full items-center justify-center rounded-full border text-2xl leading-none outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100',
                  isSelected ? 'border-foreground bg-muted' : 'border-border hover:bg-muted',
                )}
              >
                <span aria-hidden="true">{mood.emoji}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
