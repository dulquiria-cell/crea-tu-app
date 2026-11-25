import { describe, expect, it } from 'vitest';
import { companionStage, pickEmoji } from '@/lib/companions';
describe('companion growth', () => {
  it('starts at stage 0 below 3 days', () => expect(companionStage(2)).toBe(0));
  it('reaches stage 1 at 3 days', () => expect(companionStage(3)).toBe(1));
  it('reaches stage 2 at 7 days', () => expect(companionStage(7)).toBe(2));
  it('reaches stage 3 at 30 days', () => expect(companionStage(30)).toBe(3));
});
describe('free emoji avatar', () => {
  it('keeps the last emoji typed', () => expect(pickEmoji('ab🐢👩‍🚀')).toBe('👩‍🚀'));
  it('rejects plain text', () => expect(pickEmoji('hola')).toBeNull());
});
