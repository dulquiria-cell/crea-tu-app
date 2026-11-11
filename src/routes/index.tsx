import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Screen } from "@/components/app/BottomNav";
import { HabitRow } from "@/components/app/HabitRow";
import { HabitModal } from "@/components/app/HabitModal";
import { MOODS, dateKey, dayRatio, habitsFor, useStore } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hoy · MindfulHabit" },
      { name: "description", content: "Tus hábitos del día, adaptados a cómo te sientes." },
      { property: "og:title", content: "Hoy · MindfulHabit" },
      { property: "og:description", content: "Tus hábitos del día, adaptados a cómo te sientes." },
    ],
  }),
  component: Home,
});

const WD = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

function Home() {
  const { habits, moods, today, name } = useStore();
  const [sel, setSel] = useState(() => new Date());
  const [open, setOpen] = useState(false);
  const week = useMemo(() => Array.from({ length: 21 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i - 14); return d; }), []);
  const key = dateKey(sel);
  const mood = MOODS.find((m) => m.id === moods[today]);
  const heavy = key === today && (moods[today] === "awful" || moods[today] === "bad");
  const list = habitsFor(habits, sel).sort((a, b) => (a.time ?? "99") .localeCompare(b.time ?? "99"));
  const done = list.filter((h) => h.completions.includes(key)).length;

  return (
    <Screen title={key === today ? "Hoy" : sel.toLocaleDateString("es", { weekday: "long", day: "numeric" })} subtitle={`Hola, ${name}`} action={mood && <span className={`${mood.cls} flex h-11 w-11 items-center justify-center rounded-full text-2xl`} title={mood.label}>{mood.emoji}</span>}>
      <div className="no-scrollbar -mx-5 mb-5 flex snap-x gap-2 overflow-x-auto px-5" ref={(el) => { if (el && !el.dataset["s"]) { el.scrollLeft = 14 * 58 - 120; el.dataset["s"] = "1"; } }}>
        {week.map((d) => {
          const k = dateKey(d); const active = k === key; const r = dayRatio(habits, d);
          return (
            <button key={k} onClick={() => setSel(d)} className={`flex w-[50px] shrink-0 snap-center flex-col items-center gap-1 rounded-2xl py-2.5 transition-all ${active ? "bg-primary text-primary-foreground shadow-fab" : "card-soft"}`}>
              <span className="text-[11px] font-bold opacity-80">{WD[d.getDay()]}</span>
              <span className="font-display text-lg">{d.getDate()}</span>
              <span className={`h-1.5 w-1.5 rounded-full ${r >= 1 ? "bg-mood-good" : r > 0 ? "bg-mood-excellent" : "bg-transparent"} ${k === today && !active ? "ring-2 ring-primary" : ""}`} />
            </button>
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
        <h2 className="font-bold">Tus hábitos</h2>
        <span className="text-sm font-bold text-muted-foreground">{done}/{list.length}</span>
      </div>
      <div className="space-y-3">
        {list.length ? list.map((h) => <HabitRow key={h.id} h={h} date={key} heavyMode={heavy} />) : <p className="card-soft p-8 text-center text-muted-foreground">Nada programado este día 🌙</p>}
      </div>

      <button onClick={() => setOpen(true)} aria-label="Añadir hábito" className="fixed bottom-28 right-[max(1.25rem,calc(50%-13rem))] z-30 flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-fab transition-transform active:scale-90">
        <Plus className="h-8 w-8" strokeWidth={2.5} />
      </button>
      {open && <HabitModal onClose={() => setOpen(false)} />}
    </Screen>
  );
}
