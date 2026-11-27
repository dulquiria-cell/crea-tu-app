import { describe, expect, it } from 'vitest';
import { MOODS } from '@/lib/moods';
describe('available emotional choices', () => {
  it('includes all seven emotions from the reference without removing existing saved identifiers', () => {
    expect(MOODS.map(m => m.id)).toEqual(['awful', 'bad', 'poor', 'neutral', 'good', 'great', 'excellent']);
  });
});