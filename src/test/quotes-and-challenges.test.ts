import { describe, expect, it } from 'vitest';
import { DAILY_QUOTES, pickRandomQuote } from '@/lib/quotes';
import { challengeProgress, computeMyChallengeScore, describeChallenge } from '@/lib/challenges';
import { dateKey, type Friend, type Habit } from '@/lib/store';

describe('quotes', () => {
  it('provides a rich stock of quotes and avoids repeating the excluded quote', () => {
    expect(DAILY_QUOTES.length).toBeGreaterThanOrEqual(25);
    const first = DAILY_QUOTES[0];
    for (let i = 0; i < 15; i++) {
      const next = pickRandomQuote(first);
      expect(DAILY_QUOTES).toContain(next);
      expect(next).not.toBe(first);
    }
  });
});

describe('challenges', () => {
  const today = dateKey(new Date());
  const habits: Habit[] = [
    {
      id: 'h1',
      name: 'Agua',
      icon: '💧',
      purpose: '',
      color: 'ice',
      time: null,
      period: 'anytime',
      days: [0, 1, 2, 3, 4, 5, 6],
      reminder: false,
      health: false,
      completions: [today],
    },
  ];
  const friends: Friend[] = [{ id: 'f1', name: 'Mateo', avatar: '🐯', streak: 8, status: 'friend' }];

  it('computes scores and progress bars for all challenge modes', () => {
    expect(computeMyChallengeScore('total_completed', 7, habits)).toBe(1);
    expect(computeMyChallengeScore('perfect_days', 7, habits)).toBe(1);
    expect(computeMyChallengeScore('completion_rate', 1, habits)).toBe(100);

    const progress = challengeProgress(
      { id: 'w1', friend: 'Mateo', goal: 7, days: 7, type: 'completion_rate', prize: 'Café' },
      habits,
      friends,
    );
    expect(progress.myScore).toBe(14);
    expect(progress.leader).toBe('friend');
    expect(describeChallenge({ id: 'w1', friend: 'Mateo', goal: 7, days: 7, type: 'completion_rate', prize: 'Café' })).toContain('7 días');
  });
});
