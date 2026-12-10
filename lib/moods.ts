export type MoodId = 'happy' | 'sad' | 'nasty' | 'angry' | 'crying'

export type Mood = {
  id: MoodId
  label: string
  emoji: string
}

export const MOODS: readonly Mood[] = [
  { id: 'happy', label: 'Happy', emoji: '😊' },
  { id: 'sad', label: 'Sad', emoji: '😔' },
  { id: 'nasty', label: 'Nasty', emoji: '🫦' },
  { id: 'angry', label: 'Angry', emoji: '😡' },
  { id: 'crying', label: 'Crying', emoji: '😭' },
]
