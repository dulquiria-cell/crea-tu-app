import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, Sparkles } from "lucide-react";
import { Screen } from "@/components/app/BottomNav";
import { dateKey, dayRatio, habitStreak, habitsFor, overallStreak, useStore } from "@/lib/store";
import { pickRandomQuote } from "@/lib/quotes";

export const Route = createFileRoute("/stats")({
  head: () => ({ meta: [
    { title: "Estadísticas · AlmaDiaria" },
    { name: "description", content: "Calendario mensual, rachas y logros de tus hábitos." },
    { property: "og:title", content: "Estadísticas · AlmaDiaria" },
    { property: "og:description", content: "Calendario mensual, rachas y logros de tus hábitos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Stats,
});

function Stats() {
  const { habits, quote, set } = useStore();
  const [m, setM] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const now = new Date();
  const dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: dim }, (_, i) => new Date(m.getFullYear(), m.getMonth(), i + 1));
  const past = days.filter((d) => d <= now && habitsFor(habits, d).length);
  let tot = 0, dn = 0;
  past.forEach((d) => { const hs = habitsFor(habits, d); tot += hs.length; dn += hs.filter((h) => h.completions.includes(dateKey(d))).length; });
  const rate = tot ? Math.round((dn / tot) * 100) : 0;
  const perfect = past.filter((d) => dayRatio(habits, d) >= 1).length;
  const best = Math.max(0, ...habits.map(habitStreak));
  const streak = overallStreak(habits);
  const C = 2 * Math.PI * 42;

  const badges = [
    { e: "🌱", n: "Semilla plantada", d: "3 días de racha", ok: best >= 3 },
    { e: "🌿", n: "Brote", d: "7 días de racha", ok: best >= 7 },
    { e: "🌳", n: "Árbol fuerte", d: "30 días de racha", ok: best >= 30 },
    { e: "🔥", n: "Fénix", d: "Recupera una racha perdida", ok: habits.some((h) => h.completions.length > habitStreak(h) + 3) },
    { e: "⭐", n: "Día perfecto", d: "Completa todo un día", ok: perfect >= 1 },
    { e: "💎", n: "Constante", d: "10 días perfectos", ok: perfect >= 10 },
  ];

  return (
    <Screen title="Estadísticas" subtitle="Tu progreso">
      <div className="card-soft mb-4 p-4">
        <div className="mb-3 flex items-center justify-between">
          <button onClick={() => setM(new Date(m.getFullYear(), m.getMonth() - 1, 1))} className="rounded-full bg-muted p-2"><ChevronLeft className="h-4 w-4" /></button>
          <h2 className="text-lg font-semibold capitalize">{m.toLocaleDateString("es", { month: "long", year: "numeric" })}</h2>
          <button onClick={() => setM(new Date(m.getFullYear(), m.getMonth() + 1, 1))} className="rounded-full bg-muted p-2"><ChevronRight className="h-4 w-4" /></button>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-muted-foreground">
          {["D", "L", "M", "M", "J", "V", "S"].map((d, i) => <span key={i}>{d}</span>)}
          {Array.from({ length: m.getDay() }).map((_, i) => <span key={"e" + i} />)}
          {days.map((d) => {
            const r = d <= now ? dayRatio(habits, d) : 0;
            const isToday = dateKey(d) === dateKey(now);
            return <div key={d.getDate()} className={`flex aspect-square items-center justify-center rounded-xl text-sm ${r > 0.5 ? "text-primary-foreground" : "text-foreground"} ${isToday ? "ring-2 ring-foreground" : ""}`} style={{ background: r ? `color-mix(in oklab, var(--primary) ${Math.round(20 + r * 80)}%, transparent)` : "var(--muted)" }}>{d.getDate()}</div>;
          })}
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <div className="card-soft col-span-2 flex items-center gap-5 p-5">
          <svg viewBox="0 0 100 100" className="h-28 w-28 -rotate-90">
            <circle cx="50" cy="50" r="42" fill="none" stroke="var(--muted)" strokeWidth="10" />
            <circle cx="50" cy="50" r="42" fill="none" stroke="var(--primary)" strokeWidth="10" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - rate / 100)} className="transition-all duration-700" />
            <text x="50" y="56" textAnchor="middle" className="rotate-90 fill-foreground font-display text-xl" style={{ transformOrigin: "50px 50px" }}>{rate}%</text>
          </svg>
          <div><p className="text-sm font-bold text-muted-foreground">Tasa de cumplimiento</p><p className="font-display text-2xl">este mes</p></div>
        </div>
        <Metric label="Mejor racha" value={`${best} 🔥`} />
        <Metric label="Días perfectos" value={`${perfect} ⭐`} />
        <Metric label="Racha general" value={`${streak} días`} />
        <Metric label="Hábitos activos" value={habits.length} />
      </div>

      <section className="mb-5 rounded-3xl bg-warm p-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-primary">
            <Sparkles className="h-3.5 w-3.5" /> Frase del día
          </span>
          <button
            type="button"
            aria-label="Cambiar frase motivacional"
            onClick={() => set({ quote: pickRandomQuote(quote) })}
            className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
        <p className="font-display text-lg leading-snug">“{quote}”</p>
      </section>

      <h2 className="mb-3 font-bold">Insignias</h2>
      <div className="grid grid-cols-3 gap-3">
        {badges.map((b) => (
          <div key={b.n} className={`card-soft flex flex-col items-center p-3 text-center ${b.ok ? "" : "opacity-40 grayscale"}`}>
            <span className="text-4xl">{b.e}</span>
            <p className="mt-1 text-xs font-bold">{b.n}</p>
            <p className="text-[10px] text-muted-foreground">{b.d}</p>
          </div>
        ))}
      </div>
    </Screen>
  );
}
function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="card-soft p-4"><p className="text-xs font-bold text-muted-foreground">{label}</p><p className="font-display text-2xl">{value}</p></div>;
}
