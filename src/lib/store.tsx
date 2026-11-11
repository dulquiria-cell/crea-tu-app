import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Mood = "awful" | "bad" | "neutral" | "good" | "excellent";
export const MOODS: { id: Mood; label: string; emoji: string; cls: string }[] = [
  { id: "awful", label: "Fatal", emoji: "😣", cls: "bg-mood-awful" },
  { id: "bad", label: "Mal", emoji: "😕", cls: "bg-mood-bad" },
  { id: "neutral", label: "Normal", emoji: "😐", cls: "bg-mood-neutral" },
  { id: "good", label: "Bien", emoji: "🙂", cls: "bg-mood-good" },
  { id: "excellent", label: "Excelente", emoji: "🤩", cls: "bg-mood-excellent" },
];

export type Habit = {
  id: string;
  name: string;
  icon: string;
  purpose: string;
  color: string;
  time: string | null; // "HH:MM" or null = anytime
  period: "morning" | "afternoon" | "evening" | "anytime";
  days: number[]; // 0-6, Sunday=0
  reminder: boolean;
  health: boolean;
  micro?: string;
  useMicro?: string[]; // dates where micro version is used
  completions: string[]; // ISO dates
};

export type Friend = { id: string; name: string; avatar: string; streak: number; status: "friend" | "pending" };
export type Wager = { id: string; friend: string; goal: number; prize: string };

type State = {
  name: string;
  avatar: string;
  moods: Record<string, Mood>;
  habits: Habit[];
  friends: Friend[];
  wagers: Wager[];
  quote: string;
  dark: boolean;
  accent: string;
};

export const dateKey = (d: Date) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
const today = () => dateKey(new Date());
const daysAgo = (n: number) => dateKey(new Date(Date.now() - n * 86400000));
const seedDone = (pct: number) => Array.from({ length: 40 }, (_, i) => i + 1).filter((i) => (i * 7919) % 100 < pct).map(daysAgo);

const ALL = [0, 1, 2, 3, 4, 5, 6];
const initial: State = {
  name: "David",
  avatar: "🦊",
  moods: { [daysAgo(1)]: "good", [daysAgo(2)]: "neutral", [daysAgo(3)]: "excellent", [daysAgo(4)]: "bad", [daysAgo(5)]: "good", [daysAgo(6)]: "neutral" },
  habits: [
    { id: "h1", name: "Beber agua al despertar", icon: "💧", purpose: "Empezar el día con energía", color: "#9ad1d4", time: "07:00", period: "morning", days: ALL, reminder: true, health: false, completions: seedDone(80), micro: "Un sorbo de agua" },
    { id: "h2", name: "Meditar 10 minutos", icon: "🧘", purpose: "Calmar mi mente", color: "#c3b1e1", time: "08:00", period: "morning", days: ALL, reminder: true, health: true, completions: seedDone(60), micro: "3 respiraciones profundas" },
    { id: "h3", name: "Limpiar mi cuarto", icon: "🧹", purpose: "Un espacio claro, una mente clara", color: "#ffb7a5", time: "18:30", period: "evening", days: [1, 3, 5], reminder: false, health: false, completions: seedDone(45), micro: "Solo tender la cama" },
    { id: "h4", name: "Leer", icon: "📚", purpose: "Seguir aprendiendo", color: "#f6d186", time: null, period: "anytime", days: ALL, reminder: false, health: false, completions: seedDone(55), micro: "Leer una página" },
  ],
  friends: [
    { id: "f1", name: "Sofía", avatar: "🐼", streak: 23, status: "friend" },
    { id: "f2", name: "Mateo", avatar: "🐯", streak: 8, status: "friend" },
    { id: "f3", name: "Lucía", avatar: "🐰", streak: 41, status: "friend" },
    { id: "f4", name: "Diego", avatar: "🐸", streak: 0, status: "pending" },
  ],
  wagers: [{ id: "w1", friend: "Mateo", goal: 10, prize: "Una Coca-Cola" }],
  quote: "Pequeños pasos cada día construyen grandes cambios.",
  dark: false,
  accent: "oklch(0.68 0.17 35)",
};

type Ctx = State & {
  hydrated: boolean;
  set: (p: Partial<State>) => void;
  setMood: (m: Mood) => void;
  toggle: (id: string, date: string) => void;
  addHabit: (h: Habit) => void;
  toggleMicro: (id: string, date: string) => void;
  today: string;
};
const StoreCtx = createContext<Ctx | null>(null);
const KEY = "mindfulhabit-v1";

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(initial);
  const [hydrated, setH] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setS({ ...initial, ...JSON.parse(raw) });
    } catch {}
    setH(true);
  }, []);
  useEffect(() => {
    if (hydrated) localStorage.setItem(KEY, JSON.stringify(s));
    document.documentElement.classList.toggle("dark", s.dark);
    document.documentElement.style.setProperty("--primary", s.accent);
    document.documentElement.style.setProperty("--ring", s.accent);
  }, [s, hydrated]);

  const upHabit = (id: string, fn: (h: Habit) => Habit) => setS((p) => ({ ...p, habits: p.habits.map((h) => (h.id === id ? fn(h) : h)) }));
  const value: Ctx = {
    ...s,
    hydrated,
    today: today(),
    set: (p) => setS((o) => ({ ...o, ...p })),
    setMood: (m) => setS((o) => ({ ...o, moods: { ...o.moods, [today()]: m } })),
    toggle: (id, d) => upHabit(id, (h) => ({ ...h, completions: h.completions.includes(d) ? h.completions.filter((x) => x !== d) : [...h.completions, d] })),
    toggleMicro: (id, d) => upHabit(id, (h) => { const u = h.useMicro ?? []; return { ...h, useMicro: u.includes(d) ? u.filter((x) => x !== d) : [...u, d] }; }),
    addHabit: (h) => setS((o) => ({ ...o, habits: [...o.habits, h] })),
  };
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
export const useStore = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("no store");
  return c;
};

export const habitsFor = (habits: Habit[], d: Date) => habits.filter((h) => h.days.includes(d.getDay()));
export function dayRatio(habits: Habit[], d: Date) {
  const hs = habitsFor(habits, d);
  if (!hs.length) return 0;
  const k = dateKey(d);
  return hs.filter((h) => h.completions.includes(k)).length / hs.length;
}
export function overallStreak(habits: Habit[]) {
  let n = 0;
  const d = new Date();
  if (dayRatio(habits, d) < 1) d.setDate(d.getDate() - 1);
  while (n < 400 && habitsFor(habits, d).length && dayRatio(habits, d) >= 1) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function habitStreak(h: Habit) {
  let n = 0; const d = new Date();
  if (!h.completions.includes(dateKey(d))) d.setDate(d.getDate() - 1);
  while (n < 400) {
    if (!h.days.includes(d.getDay())) { d.setDate(d.getDate() - 1); continue; }
    if (!h.completions.includes(dateKey(d))) break;
    n++; d.setDate(d.getDate() - 1);
  }
  return n;
}
