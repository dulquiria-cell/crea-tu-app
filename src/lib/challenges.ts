import { dateKey, dayRatio, habitsFor, overallStreak, type Friend, type Habit, type Wager } from './store';

export type ChallengeType = 'streak' | 'completion_rate' | 'total_completed' | 'perfect_days';

export const CHALLENGE_MODES: {
  id: ChallengeType;
  label: string;
  short: string;
  sliderLabel: (days: number) => string;
}[] = [
  {
    id: 'streak',
    label: 'Racha de días',
    short: 'Primero en llegar a la meta de racha',
    sliderLabel: (d) => `Primero en llegar a ${d} ${d === 1 ? 'día' : 'días'} de racha`,
  },
  {
    id: 'completion_rate',
    label: 'Mayor % de cumplimiento',
    short: 'Mejor porcentaje de hábitos cumplidos en el periodo',
    sliderLabel: (d) => `Mayor cumplimiento en ${d} ${d === 1 ? 'día' : 'días'}`,
  },
  {
    id: 'total_completed',
    label: 'Más hábitos completados',
    short: 'Quién suma más hábitos completados en ese tiempo',
    sliderLabel: (d) => `Más hábitos completados en ${d} ${d === 1 ? 'día' : 'días'}`,
  },
  {
    id: 'perfect_days',
    label: 'Más días perfectos',
    short: 'Quién logra más días al 100% en ese tiempo',
    sliderLabel: (d) => `Más días perfectos (100%) en ${d} ${d === 1 ? 'día' : 'días'}`,
  },
];

function recentDates(windowDays: number, startedAt?: string | null): Date[] {
  const count = Math.max(1, Math.min(50, Math.round(windowDays)));
  const dates: Date[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    if (startedAt && dateKey(d) < startedAt) continue;
    dates.push(d);
  }
  return dates;
}

/** Calcula la racha general contando solo desde `startedAt` cuando el reto ya fue aceptado. */
function streakSince(habits: Habit[], startedAt?: string | null): number {
  if (!startedAt) return overallStreak(habits);
  let n = 0;
  const d = new Date();
  if (dayRatio(habits, d) < 1) d.setDate(d.getDate() - 1);
  while (n < 400 && dateKey(d) >= startedAt && habitsFor(habits, d).length && dayRatio(habits, d) >= 1) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Calcula el puntaje actual del usuario según la modalidad del reto. */
export function computeMyChallengeScore(type: ChallengeType, windowDays: number, habits: Habit[], startedAt?: string | null): number {
  if (type === 'streak') return streakSince(habits, startedAt);
  const dates = recentDates(windowDays, startedAt);
  if (!dates.length) return 0;

  if (type === 'completion_rate') {
    let scheduled = 0;
    let done = 0;
    for (const d of dates) {
      const hs = habitsFor(habits, d);
      const k = dateKey(d);
      scheduled += hs.length;
      done += hs.filter((h) => h.completions.includes(k)).length;
    }
    return scheduled > 0 ? Math.round((done / scheduled) * 100) : 0;
  }

  if (type === 'total_completed') {
    let total = 0;
    for (const d of dates) {
      const hs = habitsFor(habits, d);
      const k = dateKey(d);
      total += hs.filter((h) => h.completions.includes(k)).length;
    }
    return total;
  }

  // perfect_days
  return dates.filter((d) => habitsFor(habits, d).length > 0 && dayRatio(habits, d) >= 1).length;
}

/** Estima el puntaje determinista del amigo según su racha y el periodo del reto. */
export function computeFriendChallengeScore(type: ChallengeType, windowDays: number, friend?: Friend): number {
  const streak = friend?.streak ?? 0;
  if (type === 'streak') return streak;
  const days = Math.max(1, Math.min(50, Math.round(windowDays)));
  if (type === 'completion_rate') {
    return Math.min(100, Math.max(25, Math.round(40 + Math.min(streak, days) * (55 / Math.max(days, 1)))));
  }
  if (type === 'total_completed') {
    const avgDaily = streak > 15 ? 3 : streak > 5 ? 2 : 1;
    return Math.min(days * 4, Math.max(streak, Math.round(days * avgDaily * 0.7)));
  }
  return Math.min(days, streak);
}

export function describeChallenge(w: Wager): string {
  const type = w.type ?? 'streak';
  const days = w.days ?? w.goal;
  if (type === 'completion_rate') return `Mayor % de cumplimiento en ${days} ${days === 1 ? 'día' : 'días'}`;
  if (type === 'total_completed') return `Más hábitos completados en ${days} ${days === 1 ? 'día' : 'días'}`;
  if (type === 'perfect_days') return `Más días perfectos en ${days} ${days === 1 ? 'día' : 'días'}`;
  return `Primero en llegar a ${w.goal} ${w.goal === 1 ? 'día' : 'días'} de racha`;
}

export function challengeProgress(w: Wager, habits: Habit[], friends: Friend[], myName = 'Tú') {
  const type: ChallengeType = w.type ?? 'streak';
  const windowDays = w.days ?? w.goal;
  const friend = friends.find((f) => f.name === w.friend);
  const myScore = computeMyChallengeScore(type, windowDays, habits, w.startedAt);
  const friendScore = typeof w.opponentScore === 'number'
    ? w.opponentScore
    : w.startedAt
      ? 0
      : computeFriendChallengeScore(type, windowDays, friend);

  const target =
    type === 'completion_rate'
      ? 100
      : type === 'total_completed'
        ? Math.max(windowDays * 3, myScore, friendScore, 1)
        : Math.max(windowDays, myScore, friendScore, 1);

  const myPct = Math.min(100, Math.round((myScore / target) * 100));
  const friendPct = Math.min(100, Math.round((friendScore / target) * 100));
  const unit = type === 'completion_rate' ? '%' : type === 'total_completed' ? ' hábitos' : ' d';
  const leader: 'me' | 'friend' | 'tie' = myScore > friendScore ? 'me' : friendScore > myScore ? 'friend' : 'tie';
  const finished = w.status === 'pending' ? false : type === 'streak' ? myScore >= w.goal || friendScore >= w.goal : false;
  const winnerName = leader === 'me' ? myName : leader === 'friend' ? w.friend : myName;

  return { type, windowDays, myScore, friendScore, myPct, friendPct, unit, leader, finished, winnerName };
}
