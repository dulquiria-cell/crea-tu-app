export function validHabit(name: string, days: number[], goal: number) {
  return name.trim().length > 0 && days.length > 0 && days.every(d => d >= 0 && d <= 6) && Number.isFinite(goal) && goal >= 1;
}
export function advanceProgress(current: number, goal: number) {
  return current >= goal ? 0 : Math.min(goal, current + 1);
}