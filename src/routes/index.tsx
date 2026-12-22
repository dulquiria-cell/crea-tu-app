import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, List, Grid2X2, Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { toast } from "sonner";
import { Screen } from "@/components/app/BottomNav";
import { HabitRow } from "@/components/app/HabitRow";
import { HabitModal } from "@/components/app/HabitModal";
import { Button } from '@/components/ui/button';
import { Link } from '@tanstack/react-router';
import { colorValue } from '@/lib/personalization';
import { MoodFace } from '@/components/app/MoodCheckin';
import { companionImage, companionStage } from '@/lib/companions';
import type { CSSProperties } from 'react';
import { MOODS, dateKey, dayRatio, habitStreak, habitsFor, useStore } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hoy · AlmaDiaria" },
      { name: "description", content: "Tus hábitos del día, adaptados a cómo te sientes." },
      { property: "og:title", content: "Hoy · AlmaDiaria" },
      { property: "og:description", content: "Tus hábitos del día, adaptados a cómo te sientes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const WD = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function Home() {
  const { habits, moods, today, name, user, avatar, avatarBg, view, set, setMood, toggle, hydrated, syncStatus, syncError, retrySync, companion, companionName } = useStore();
  const stage = companionStage(Math.max(0, ...habits.map(habitStreak)));
  const [sel, setSel] = useState(() => new Date());
  const [open, setOpen] = useState(false);
  const [moodPicker, setMoodPicker] = useState(false);
  const week = useMemo(() => Array.from({ length: 21 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i - 14); return d; }), []);
  const tableWeek = Array.from({ length: 7 }, (_,i) => { const d=new Date(sel); d.setDate(d.getDate()-((d.getDay()+6)%7)+i); return d; });
  const key = dateKey(sel);
  const mood = MOODS.find((m) => m.id === moods[today]);
  const heavy = key === today && (moods[today] === "awful" || moods[today] === "bad");
  const list = habitsFor(habits, sel).sort((a, b) => (a.time ?? "99") .localeCompare(b.time ?? "99"));
  const done = list.filter((h) => h.completions.includes(key)).length;

  return (
    <Screen title={key === today ? "Hoy" : sel.toLocaleDateString("es", { weekday: "long", day: "numeric" })} subtitle={name.trim() ? `Hola, ${name.trim()}` : "Hola"} action={<Button asChild variant="ghost" className={`h-11 rounded-full ${user && avatarBg ? 'w-11 p-0 text-xl' : 'bg-card'}`} style={user && avatarBg ? { background: colorValue(avatarBg) } : undefined}><Link to={user ? '/settings' : '/auth'} aria-label={user ? 'Mi cuenta' : 'Iniciar sesión'}>{user ? avatar : 'Entrar'}</Link></Button>}>
      {syncStatus === 'loading' && <p role="status" className="mb-4 text-sm">Recuperando tu espacio…</p>}
      {syncError && <div className="mb-4"><p role="alert" className="text-sm text-destructive">{syncError}</p><Button variant="outline" onClick={retrySync}>Reintentar</Button></div>}
      <div className="mb-4 flex items-center justify-between gap-4"><div><h2 className="text-xl">Cada paso cuenta</h2><p className="mt-1 text-sm text-muted-foreground">{done === list.length && list.length ? '¡Lo hiciste! Celebra tu día.' : 'A tu ritmo, sin prisa.'}</p>{mood ? (
        <button
          type="button"
          onClick={() => setMoodPicker(true)}
          aria-label={`Cambiar estado de ánimo (${mood.label})`}
          className="mt-2 inline-flex items-center gap-2 rounded-full pr-2.5 text-xs font-bold transition-colors hover:bg-muted/70 active:scale-95"
        >
          <span className="mini-mood"><MoodFace id={mood.id} cls={mood.cls} /></span>
          <span>{mood.label}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setMoodPicker(true)}
          className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground"
        >
          ¿Cómo te sientes hoy?
        </button>
      )}</div><figure className="shrink-0 text-center"><img src={companionImage(companion, stage)} alt={`${companionName}, tu compañero`} width={112} height={112} className="h-28 w-28 object-contain object-bottom" />{companionName.trim() && <figcaption className="relative z-10 -mt-2.5 text-[11px] font-bold text-muted-foreground">{companionName}</figcaption>}</figure></div>
      <div className="no-scrollbar -mx-5 mb-4 flex snap-x gap-2 overflow-x-auto px-5" ref={(el) => { if (el && !el.dataset["s"]) { el.scrollLeft = 14 * 58 - 120; el.dataset["s"] = "1"; } }}>
        {week.map((d) => {
          const k = dateKey(d); const active = k === key; const r = dayRatio(habits, d);
          return (
            <Button variant="ghost" key={k} onClick={() => setSel(d)} className={`flex w-[50px] shrink-0 snap-center flex-col items-center gap-1 h-auto rounded-2xl px-0 py-2.5 transition-all ${active ? "bg-primary text-primary-foreground shadow-fab" : "card-soft"}`}>
              <span className="text-[11px] font-bold opacity-80">{WD[d.getDay()]}</span>
              <span className="font-display text-lg">{d.getDate()}</span>
              <span className={`h-1.5 w-1.5 rounded-full ${r >= 1 ? "bg-mood-good" : r > 0 ? "bg-mood-excellent" : "bg-transparent"} ${k === today && !active ? "ring-2 ring-primary" : ""}`} />
            </Button>
          );
        })}
      </div>

      {heavy && (
        <div className="mb-4 rounded-3xl bg-warm p-4">
          <p className="font-display text-lg">Hoy se siente pesado 💛</p>
          <p className="text-sm text-muted-foreground">Está bien hacer lo mínimo. Cambia tus tareas pesadas por su versión mini o solo haz lo que puedas.</p>
        </div>
      )}

      <div className="mb-3 flex items-center justify-between">
        <div className="flex gap-1"><Button size="icon" variant={view === 'list' ? 'secondary' : 'ghost'} aria-label="Vista lista" onClick={() => set({ view: 'list' })}><List /></Button><Button size="icon" variant={view === 'week' ? 'secondary' : 'ghost'} aria-label="Vista semanal" onClick={() => set({ view: 'week' })}><Grid2X2 /></Button></div>
        <h2 className="font-bold">Tus hábitos</h2>
        <span className="text-sm font-bold text-muted-foreground">{done}/{list.length}</span>
      </div>
      {view === 'week' ? <section className="pb-4"><div className="mb-3 flex items-center justify-between"><Button variant="ghost" size="icon" aria-label="Semana anterior" onClick={() => { const d=new Date(sel); d.setDate(d.getDate()-7); setSel(d); }}><ChevronLeft /></Button><span className="text-sm font-bold">{tableWeek[0]?.toLocaleDateString('es', { day:'numeric', month:'short' })} – {tableWeek[6]?.toLocaleDateString('es', { day:'numeric', month:'short' })}</span><Button variant="ghost" size="icon" aria-label="Semana siguiente" onClick={() => { const d=new Date(sel); d.setDate(d.getDate()+7); setSel(d); }}><ChevronRight /></Button></div><div className="no-scrollbar overflow-x-auto pb-4"><div className="week-table"><span className="text-xs font-bold text-muted-foreground">Hábito</span>{tableWeek.map(d => <span key={dateKey(d)} className="text-center text-[10px] font-bold">{WD[d.getDay()]}<br />{d.getDate()}</span>)}{habits.map(h => <div key={h.id} className="contents"><span className="break-words pr-2 text-xs font-semibold">{h.icon} {h.name}</span>{tableWeek.map(d => { const key=dateKey(d), done=h.completions.includes(key), activeDay=h.days.includes(d.getDay()) && (!h.createdAt || key >= h.createdAt) && (!h.endDate || key <= h.endDate); return <Button key={key} variant="ghost" disabled={!activeDay} aria-label={`${done ? 'Desmarcar' : 'Completar'} ${h.name} ${key}`} className={`week-cell ${done ? 'completed' : ''}`} style={{ '--chosen-color':colorValue(h.color) } as CSSProperties} onClick={() => toggle(h.id,key)}>{done ? <Check /> : activeDay ? '' : '·'}</Button>; })}</div>)}</div></div></section> : <div className="space-y-3 pb-4">
        {list.length ? list.map((h) => <HabitRow key={h.id} h={h} date={key} heavyMode={heavy} />) : <p className="card-soft p-8 text-center text-muted-foreground">Nada programado este día 🌙</p>}
      </div>}

      <Button disabled={!hydrated} onClick={() => setOpen(true)} aria-label="Añadir hábito" className="fixed bottom-24 right-[max(1.25rem,calc(50%-13rem))] z-30 flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-fab transition-transform active:scale-90">
        <Plus className="h-8 w-8" strokeWidth={2.5} />
      </Button>
      {open && <HabitModal onClose={() => setOpen(false)} />}
      {moodPicker && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cambiar estado de ánimo"
          onClick={() => setMoodPicker(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/30 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-[2rem] bg-background p-6 pb-10 animate-in slide-in-from-bottom"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold">¿Cómo te sientes ahora?</h3>
                <p className="text-xs text-muted-foreground">Ajustaremos tus hábitos pendientes de hoy según tu ánimo.</p>
              </div>
              <Button variant="ghost" size="icon" aria-label="Cerrar" onClick={() => setMoodPicker(false)}>
                <X />
              </Button>
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              {MOODS.map((m) => {
                const activeMood = moods[today] === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      const prevHeavy = moods[today] === "awful" || moods[today] === "bad";
                      const nextHeavy = m.id === "awful" || m.id === "bad";
                      setMood(m.id);
                      setMoodPicker(false);
                      if (nextHeavy && !prevHeavy) {
                        toast("Ajustamos tus hábitos pendientes a su versión mini 💛");
                      } else if (!nextHeavy && prevHeavy) {
                        toast.success("¡Qué gusto que estés mejor! Volvimos tus hábitos pendientes a su versión normal 🌱");
                      } else {
                        toast(`Ánimo actualizado: ${m.label}`);
                      }
                    }}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl p-2.5 transition-all ${activeMood ? "bg-secondary ring-2 ring-primary" : "bg-muted/60 hover:bg-muted"}`}
                  >
                    <span className="mini-mood"><MoodFace id={m.id} cls={m.cls} /></span>
                    <span className="text-[11px] font-bold">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </Screen>
  );
}
