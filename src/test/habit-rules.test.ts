import { describe, expect, it } from 'vitest';
import { advanceProgress, validHabit } from '@/lib/habit-rules';
describe('Personal habit goals', () => {
  it('requires a scheduled day', () => expect(validHabit('Leer', [], 1)).toBe(false));
  it('requires a positive goal', () => expect(validHabit('Agua', [1], 0)).toBe(false));
  it('completes a three-unit goal on the third increment', () => expect(advanceProgress(2, 3)).toBe(3));
  it('resets a completed goal when unchecked', () => expect(advanceProgress(3, 3)).toBe(0));
});