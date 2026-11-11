import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Screen } from "@/components/app/BottomNav";
import { MOODS, dateKey, useStore } from "@/lib/store";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [
    { title: "Ajustes · MindfulHabit" },
    { name: "description", content: "Tu perfil, resumen de ánimo semanal, frase diaria y tema." },
    { property: "og:title", content: "Ajustes · MindfulHabit" },
    { property: "og:description", content: "Tu perfil, resumen de ánimo semanal, frase diaria y tema." },
  ] }),
  component: Settings,
});

const ACCENTS = ["oklch(0.68 0.17 35)", "oklch(0.65 0.15 160)", "oklch(0.62 0.15 245)", "oklch(0.66 0.2 0)", "oklch(0.75 0.15 80)"];
const AVATARS = ["🦊", "🐼", "🐨", "🦁", "🐙", "🌻"];
const WD = ["D", "L", "M", "M", "J", "V", "S"];

function Settings() {
  const { name, avatar, moods, quote, dark, accent, set } = useStore();
  const [editQ, setEditQ] = useState(false);
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
  const lvl = (m?: string) => (m ? MOODS.findIndex((x) => x.id === m) + 1 : 0);

  return (
    <Screen title="Ajustes">
      <div className="card-soft mb-4 flex items-center gap-4 p-5">
        <button onClick={() => set({ avatar: AVATARS[(AVATARS.indexOf(avatar) + 1) % AVATARS.length] ?? "🦊" })} className="flex h-16 w-16 items-center justify-center rounded-full bg-warm text-4xl" aria-label="Cambiar avatar">{avatar}</button>
        <input value={name} onChange={(e) => set({ name: e.target.value })} className="min-w-0 flex-1 bg-transparent font-display text-2xl outline-none" aria-label="Nombre" />
      </div>

      <div className="card-soft mb-4 p-5">
        <h2 className="mb-4 font-bold">Ánimo de la semana</h2>
        <div className="flex h-36 items-end justify-between gap-2">
          {week.map((d) => {
            const m = moods[dateKey(d)]; const mood = MOODS.find((x) => x.id === m);
            return (
              <div key={d.toISOString()} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-lg">{mood?.emoji ?? "·"}</span>
                <div className={`w-full rounded-xl ${mood?.cls ?? "bg-muted"}`} style={{ height: `${Math.max(lvl(m), 0.4) * 16}px` }} />
                <span className="text-[11px] font-bold text-muted-foreground">{WD[d.getDay()]}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mb-4 rounded-3xl bg-warm p-5">
        <div className="mb-2 flex items-center justify-between"><h2 className="font-bold">Frase del día</h2><button onClick={() => setEditQ(!editQ)} aria-label="Editar frase"><Pencil className="h-4 w-4" /></button></div>
        {editQ ? <textarea autoFocus value={quote} onChange={(e) => set({ quote: e.target.value })} onBlur={() => setEditQ(false)} rows={3} className="w-full resize-none rounded-2xl bg-background/60 p-3 outline-none" /> : <p className="font-display text-xl">“{quote}”</p>}
      </div>

      <div className="card-soft divide-y">
        <label className="flex items-center justify-between p-4 font-semibold">🌙 Modo oscuro<Switch checked={dark} onCheckedChange={(v) => set({ dark: v })} /></label>
        <div className="flex items-center justify-between p-4 font-semibold">🎨 Color de acento
          <div className="flex gap-2">{ACCENTS.map((c) => <button key={c} aria-label="Color" onClick={() => set({ accent: c })} className={`h-7 w-7 rounded-full ${accent === c ? "ring-2 ring-foreground ring-offset-2 ring-offset-background" : ""}`} style={{ background: c }} />)}</div>
        </div>
      </div>
    </Screen>
  );
}
