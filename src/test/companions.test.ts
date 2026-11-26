import { describe, expect, it } from 'vitest';
import { companionStage, pickEmoji } from '@/lib/companions';
describe('companion growth', () => {
  it('stays at stage 0 before 7 days', () => expect(companionStage(6)).toBe(0));
  it('first change at 7 days', () => expect(companionStage(7)).toBe(1));
  it('changes at one month (30 days)', () => expect(companionStage(30)).toBe(2));
  it('changes at 4 months (120 days)', () => expect(companionStage(120)).toBe(3));
  it('final stage at 6 months (180 days)', () => expect(companionStage(180)).toBe(4));
  it('not final at 179 days', () => expect(companionStage(179)).toBe(3));
});
describe('free emoji avatar', () => {
  it('keeps the last emoji typed', () => expect(pickEmoji('ab🐢👩‍🚀')).toBe('👩‍🚀'));
  it('rejects plain text', () => expect(pickEmoji('hola')).toBeNull());
});
