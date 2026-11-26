const imgs = import.meta.glob('../assets/companions/*.webp', { eager: true, import: 'default' }) as Record<string, string>;

export type CompanionId = 'plant' | 'cat' | 'chick' | 'butterfly' | 'macaw' | 'turtle';
export const COMPANIONS: { id: CompanionId; label: string }[] = [
  { id: 'plant', label: 'Plantita' }, { id: 'cat', label: 'Gatito' }, { id: 'chick', label: 'Pollito' },
  { id: 'butterfly', label: 'Mariposa' }, { id: 'macaw', label: 'Guacamayo' }, { id: 'turtle', label: 'Tortuguita' },
];
/** Growth thresholds in days of best streak: 7 days, ~1 month, ~4 months, ~6 months. */
export const STAGES = [0, 7, 30, 120, 180] as const;

/** Stage index (0-4) from the best current habit streak in days. */
export function companionStage(bestStreak: number) {
  let s = 0;
  STAGES.forEach((min, i) => { if (bestStreak >= min) s = i; });
  return s;
}
export const companionImage = (id: string, stage: number) =>
  imgs[`../assets/companions/${id}-${stage}.webp`] ?? imgs['../assets/companions/plant-0.webp'] ?? '';

/** Keeps only the last emoji typed (any emoji from the phone keyboard). */
export function pickEmoji(text: string) {
  const parts = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map(p => p.segment).filter(g => /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g));
  return parts.at(-1) ?? null;
}
