import { useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';
import { useRouter } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { advanceProgress } from './habit-rules';
import { StoreContext } from './store-context';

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
  goal?: number;
  unit?: string;
  kind?: 'build' | 'quit';
  progress?: Record<string, number>;
  completions: string[]; // ISO dates
};

export type Friend = { id: string; name: string; avatar: string; streak: number; status: "friend" | "pending" };
export type Wager = { id: string; friend: string; goal: number; prize: string };

export type State = {
  name: string;
  avatar: string;
  moods: Record<string, Mood>;
  habits: Habit[];
  friends: Friend[];
  wagers: Wager[];
  quote: string;
  dark: boolean;
  accent: string;
  background: string;
  celebrations: boolean;
  view: "list" | "week";
  companion: string;
  companionName: string;
};

export const dateKey = (d: Date) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
const today = () => dateKey(new Date());
const daysAgo = (n: number) => dateKey(new Date(Date.now() - n * 86400000));
const seedDone = (pct: number) => Array.from({ length: 40 }, (_, i) => i + 1).filter((i) => (i * 7919) % 100 < pct).map(daysAgo);

const ALL = [0, 1, 2, 3, 4, 5, 6];
export const makeInitial = (): State => ({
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
  accent: "coral",
  background: "garden",
  celebrations: true,
  view: "list",
  companion: "plant",
  companionName: "Brotecito",
});

export type StoreContextValue = State & {
  hydrated: boolean;
  user: User | null;
  authReady: boolean;
  syncStatus: 'guest' | 'loading' | 'saving' | 'saved' | 'error';
  syncError: string;
  retrySync: () => void;
  signOut: () => Promise<void>;
  updateHabit: (h: Habit) => void;
  deleteHabit: (id: string) => void;
  set: (p: Partial<State>) => void;
  setMood: (m: Mood) => void;
  toggle: (id: string, date: string) => void;
  addHabit: (h: Habit) => void;
  toggleMicro: (id: string, date: string) => void;
  today: string;
};
const KEY = "mindfulhabit-v1";

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(makeInitial);
  const [hydrated, setH] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<StoreContextValue['syncStatus']>('guest');
  const [syncError, setSyncError] = useState('');
  const owner = useRef<string | null>(null);
  const revision = useRef(0);
  const saved = useRef('');
  const latest = useRef(s);
  const busy = useRef(false);
  const loaded = useRef(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  latest.current = s;

  useEffect(() => {
    let active = true;
    let generation = 0;
    const guest = () => {
      loaded.current = false; owner.current = null; saved.current = '';
      let next = makeInitial();
      try { const raw = localStorage.getItem(KEY); if (raw) next = { ...next, ...JSON.parse(raw) }; } catch {}
      setS(next); setUser(null); setH(true); setAuthReady(true); setSyncStatus('guest'); setSyncError('');
    };
    const loadUser = async (u: User | null) => {
      const ticket = ++generation;
      if (!u) { guest(); return; }
      if (owner.current === u.id && loaded.current) { setUser(u); return; }
      owner.current = u.id; loaded.current = false; setUser(u); setH(false); setAuthReady(true); setSyncStatus('loading');
      setS({ ...makeInitial(), name: 'Mi espacio', avatar: '🌱', habits: [], moods: {}, friends: [], wagers: [] });
      const { data, error } = await supabase.from('profiles').select('*').eq('id', u.id).single();
      if (!active || ticket !== generation) return;
      if (error) { setSyncStatus('error'); setSyncError('No pudimos cargar tus datos. Vuelve a intentarlo.'); return; }
      const empty = { ...makeInitial(), name: data.display_name || 'Mi espacio', avatar: data.avatar, habits: [], moods: {}, friends: [], wagers: [] };
      const next = data.app_state ? { ...empty, ...(data.app_state as unknown as State) } : empty;
      revision.current = data.revision; saved.current = JSON.stringify(next); latest.current = next;
      setS(next); loaded.current = true; setH(true); setSyncError(''); setSyncStatus('saved');
    };
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== 'INITIAL_SESSION' && event !== 'SIGNED_IN' && event !== 'SIGNED_OUT' && event !== 'USER_UPDATED') return;
      void loadUser(session?.user ?? null);
      if (event !== 'INITIAL_SESSION') {
        void router.invalidate();
        if (event !== 'SIGNED_OUT') void queryClient.invalidateQueries();
      }
    });
    void supabase.auth.getUser().then(({ data }) => { if (active) void loadUser(data.user); });
    return () => { active = false; generation++; listener.subscription.unsubscribe(); };
  }, [router, queryClient]);

  const save = async () => {
    const id = owner.current;
    if (!id || !loaded.current || busy.current) return;
    const snapshot = latest.current;
    const serialized = JSON.stringify(snapshot);
    if (serialized === saved.current) return;
    busy.current = true; setSyncStatus('saving');
    const { data, error } = await supabase.from('profiles').update({
      app_state: JSON.parse(serialized), display_name: snapshot.name, avatar: snapshot.avatar,
    }).eq('id', id).eq('revision', revision.current).select('revision').maybeSingle();
    busy.current = false;
    if (owner.current !== id) return;
    if (error || !data) {
      setSyncStatus('error');
      setSyncError(error ? 'No se guardaron los últimos cambios. Revisa tu conexión y vuelve a intentar.' : 'Otro dispositivo hizo cambios. Recarga para recuperar la versión guardada antes de seguir.');
      return;
    }
    revision.current = data.revision; saved.current = serialized; setSyncError(''); setSyncStatus('saved');
    if (JSON.stringify(latest.current) !== serialized) void save();
  };

  useEffect(() => {
    if (!hydrated) return;
    if (!user) localStorage.setItem(KEY, JSON.stringify(s));
    document.documentElement.classList.toggle('dark', s.dark);
    document.documentElement.dataset['scene'] = s.background;
    const accent = s.accent.startsWith('oklch') || s.accent.startsWith('#') ? s.accent : `var(--swatch-${s.accent})`;
    document.documentElement.style.setProperty('--primary', accent);
    document.documentElement.style.setProperty('--ring', accent);
    if (!user || syncStatus === 'error') return;
    const timer = setTimeout(() => { void save(); }, 450);
    return () => clearTimeout(timer);
  }, [s, hydrated, user]);

  useEffect(() => {
    if (!user) return;
    const pull = async () => {
      if (!loaded.current || busy.current || JSON.stringify(latest.current) !== saved.current) return;
      const id = owner.current;
      if (!id) return;
      const { data } = await supabase.from('profiles').select('*').eq('id', id).single();
      if (owner.current !== id || !data || data.revision === revision.current || JSON.stringify(latest.current) !== saved.current) return;
      if (data.app_state) {
        const next = { ...makeInitial(), ...(data.app_state as unknown as State) };
        revision.current = data.revision; saved.current = JSON.stringify(next); latest.current = next; setS(next);
      }
    };
    const timer = setInterval(() => { void pull(); }, 12000);
    window.addEventListener('focus', pull);
    return () => { clearInterval(timer); window.removeEventListener('focus', pull); };
  }, [user]);

  const upHabit = (id: string, fn: (h: Habit) => Habit) => setS((p) => ({ ...p, habits: p.habits.map((h) => (h.id === id ? fn(h) : h)) }));
  const value: StoreContextValue = {
    ...s, hydrated, user, authReady, syncStatus, syncError,
    retrySync: () => { if (!loaded.current) { window.location.reload(); return; } void save(); },
    signOut: async () => {
      await save();
      if (JSON.stringify(latest.current) !== saved.current && owner.current) throw new Error('Espera a que se guarden tus cambios antes de salir.');
      await queryClient.cancelQueries(); queryClient.clear();
      const { error } = await supabase.auth.signOut(); if (error) throw error;
      loaded.current = false; owner.current = null;
      await router.navigate({ to: '/auth', replace: true });
    },
    today: today(),
    set: (p) => setS((o) => ({ ...o, ...p })),
    setMood: (m) => setS((o) => ({ ...o, moods: { ...o.moods, [today()]: m } })),
    toggle: (id, d) => upHabit(id, (h) => {
      const goal = h.goal ?? 1;
      const current = h.completions.includes(d) ? goal : (h.progress?.[d] ?? 0);
      const progress = advanceProgress(current, goal);
      return { ...h, progress: { ...h.progress, [d]: progress }, completions: progress >= goal ? [...h.completions.filter(x => x !== d), d] : h.completions.filter(x => x !== d) };
    }),
    toggleMicro: (id, d) => upHabit(id, (h) => { const u = h.useMicro ?? []; return { ...h, useMicro: u.includes(d) ? u.filter((x) => x !== d) : [...u, d] }; }),
    addHabit: (h) => setS((o) => ({ ...o, habits: [...o.habits, h] })),
    updateHabit: (h) => upHabit(h.id, () => h),
    deleteHabit: (id) => setS(o => ({ ...o, habits: o.habits.filter(h => h.id !== id) })),
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
export const useStore = () => {
  const c = useContext(StoreContext);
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
