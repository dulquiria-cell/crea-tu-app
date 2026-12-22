import { useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';
import { useRouter } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { advanceProgress } from './habit-rules';
import { trackEvent } from './analytics';
import { checkDueReminders, subscribeToPush } from './notifications';
import { StoreContext } from './store-context';

import type { ChallengeType } from './challenges';
import type { Mood } from './moods';
export { MOODS, type Mood } from './moods';

export type Habit = {
  id: string;
  name: string;
  icon: string;
  purpose: string;
  color: string;
  time: string | null; // "HH:MM" or null = anytime
  period: "morning" | "afternoon" | "evening" | "anytime";
  days: number[]; // 0-6, Sunday=0
  createdAt?: string; // ISO "YYYY-MM-DD" day the habit was created
  endDate?: string | null; // ISO "YYYY-MM-DD" optional final day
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
export type Wager = {
  id: string;
  friend: string;
  friendId?: string;
  goal: number;
  prize: string;
  type?: ChallengeType;
  days?: number;
  status?: 'pending' | 'accepted' | 'rejected';
  startedAt?: string | null;
  opponentScore?: number;
};

export type State = {
  name: string;
  avatar: string;
  avatarBg?: string;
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

export const makeInitial = (): State => ({
  name: "",
  avatar: "🌱",
  moods: {},
  habits: [],
  friends: [],
  wagers: [],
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
      const meta = u.user_metadata as Record<string, unknown> | undefined;
      const providerName =
        (typeof meta?.["full_name"] === "string" && meta["full_name"].trim()) ||
        (typeof meta?.["name"] === "string" && meta["name"].trim()) ||
        (typeof meta?.["display_name"] === "string" && meta["display_name"].trim()) ||
        "";
      owner.current = u.id; loaded.current = false; setUser(u); setH(false); setAuthReady(true); setSyncStatus('loading');
      setS({ ...makeInitial(), name: providerName, avatar: '🌱', habits: [], moods: {}, friends: [], wagers: [] });
      const { data, error } = await supabase.from('profiles').select('*').eq('id', u.id).single();
      if (!active || ticket !== generation) return;
      if (error) { setSyncStatus('error'); setSyncError('No pudimos cargar tus datos. Vuelve a intentarlo.'); return; }
      const dbName = data.display_name && data.display_name !== 'Mi espacio' ? data.display_name : '';
      const empty = { ...makeInitial(), name: dbName || providerName, avatar: data.avatar, habits: [], moods: {}, friends: [], wagers: [] };
      const rawState = data.app_state ? (data.app_state as unknown as State) : null;
      const merged = rawState ? { ...empty, ...rawState } : empty;
      const next = (!merged.name.trim() || merged.name === 'Mi espacio') && providerName ? { ...merged, name: providerName } : merged;
      revision.current = data.revision; saved.current = rawState && next.name === merged.name ? JSON.stringify(next) : ''; latest.current = next;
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

  useEffect(() => {
    if (!hydrated) return;
    if (user?.id) void subscribeToPush(user.id);
    checkDueReminders(latest.current.habits);
    const id = window.setInterval(() => checkDueReminders(latest.current.habits), 30000);
    return () => window.clearInterval(id);
  }, [hydrated, user?.id]);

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
    setMood: (m) => setS((o) => {
      const d = today();
      const dow = new Date().getDay();
      const isHeavy = m === "awful" || m === "bad";
      const habits = o.habits.map((h) => {
        if (!h.micro || !h.days.includes(dow) || h.completions.includes(d)) return h;
        const u = h.useMicro ?? [];
        const has = u.includes(d);
        if (isHeavy && !has) return { ...h, useMicro: [...u, d] };
        if (!isHeavy && has) return { ...h, useMicro: u.filter((x) => x !== d) };
        return h;
      });
      return { ...o, moods: { ...o.moods, [d]: m }, habits };
    }),
    toggle: (id, d) => upHabit(id, (h) => {
      const goal = h.goal ?? 1;
      const current = h.completions.includes(d) ? goal : (h.progress?.[d] ?? 0);
      const progress = advanceProgress(current, goal);
      if (progress >= goal && !h.completions.includes(d)) trackEvent("habit_completed");
      return { ...h, progress: { ...h.progress, [d]: progress }, completions: progress >= goal ? [...h.completions.filter(x => x !== d), d] : h.completions.filter(x => x !== d) };
    }),
    toggleMicro: (id, d) => upHabit(id, (h) => { const u = h.useMicro ?? []; return { ...h, useMicro: u.includes(d) ? u.filter((x) => x !== d) : [...u, d] }; }),
    addHabit: (h) => { trackEvent("habit_created"); setS((o) => ({ ...o, habits: [...o.habits, h] })); },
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

export const habitsFor = (habits: Habit[], d: Date) => {
  const k = dateKey(d);
  return habits.filter((h) => h.days.includes(d.getDay()) && (!h.createdAt || k >= h.createdAt) && (!h.endDate || k <= h.endDate));
};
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
