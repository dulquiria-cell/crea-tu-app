export type Mood = 'awful' | 'bad' | 'poor' | 'neutral' | 'good' | 'great' | 'excellent';
export const MOODS: { id: Mood; label: string; emoji: string; cls: string }[] = [
  { id: 'awful', label: 'Fatal', emoji: '😣', cls: 'bg-mood-awful' },
  { id: 'bad', label: 'Mal', emoji: '😔', cls: 'bg-mood-bad' },
  { id: 'poor', label: 'Regular', emoji: '😕', cls: 'bg-mood-poor' },
  { id: 'neutral', label: 'Neutral', emoji: '😐', cls: 'bg-mood-neutral' },
  { id: 'good', label: 'Bien', emoji: '🙂', cls: 'bg-mood-good' },
  { id: 'great', label: 'Muy bien', emoji: '😊', cls: 'bg-mood-great' },
  { id: 'excellent', label: 'Excelente', emoji: '🤩', cls: 'bg-mood-excellent' },
];