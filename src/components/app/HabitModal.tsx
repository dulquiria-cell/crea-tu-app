import { useState } from "react";
import { X, ChevronLeft } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useStore, type Habit } from "@/lib/store";

const PALETTES: Record<string, string[]> = {
  "Nostalgia Vintage": ["#d4a373", "#ccd5ae", "#e9edc9", "#faedcd", "#b5838d"],
  Dopamina: ["#ff5d8f", "#ffd23f", "#3bceac", "#5e60ce", "#ff8c42"],
  Macaron: ["#ffc8dd", "#bde0fe", "#cdb4db", "#fdffb6", "#caffbf"],
  "Smoothie & Jugo": ["#ffb4a2", "#f6bd60", "#84dcc6", "#f28482", "#a3c4f3"],
};
const ICONS = ["💧", "🧘", "📚", "🏃", "🥗", "😴", "✍️", "🌿", "🎨", "🧹", "💊", "🙏", "🎧", "☀️", "🚶", "💪"];
const TEMPLATES = [
  { title: "Saludable", emoji: "🥑", bg: "#caffbf", habits: [{ name: "Comer una fruta", icon: "🍎", micro: "Un bocado de fruta" }, { name: "Caminar 20 min", icon: "🚶", micro: "Caminar 2 min" }] },
  { title: "Positivo", emoji: "🌈", bg: "#ffc8dd", habits: [{ name: "Escribir 3 gratitudes", icon: "🙏", micro: "Una gratitud" }] },
  { title: "Mini hábitos", emoji: "🌱", bg: "#fdffb6", habits: [{ name: "Una flexión", icon: "💪", micro: "Una flexión" }] },
  { title: "Mindfulness", emoji: "🧘", bg: "#bde0fe", habits: [{ name: "Respirar 5 min", icon: "🌿", micro: "3 respiraciones" }] },
];
const DAYS = ["D", "L", "M", "M", "J", "V", "S"];

export function HabitModal({ onClose }: { onClose: () => void }) {
  const { addHabit } = useStore();
  const [step, setStep] = useState<"pick" | "form">("pick");
  const [f, setF] = useState({ name: "", icon: "💧", purpose: "", micro: "", color: "#bde0fe", period: "morning" as Habit["period"], time: "07:00", days: [0, 1, 2, 3, 4, 5, 6], reminder: true, health: false });
  const [pal, setPal] = useState("Macaron");
  const up = (p: Partial<typeof f>) => setF((o) => ({ ...o, ...p }));

  const save = () => {
    if (!f.name.trim()) return;
    addHabit({ id: crypto.randomUUID(), name: f.name, icon: f.icon, purpose: f.purpose, ...(f.micro ? { micro: f.micro } : {}), color: f.color, period: f.period, time: f.period === "anytime" ? null : f.time, days: f.days, reminder: f.reminder, health: f.health, completions: [] });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-background animate-in slide-in-from-bottom duration-300">
      <div className="mx-auto max-w-md px-5 pb-16 pt-6">
        <div className="mb-5 flex items-center justify-between">
          {step === "form" ? <button onClick={() => setStep("pick")} className="rounded-full bg-muted p-2"><ChevronLeft className="h-5 w-5" /></button> : <span />}
          <h2 className="text-lg font-semibold">Nuevo hábito</h2>
          <button onClick={onClose} aria-label="Cerrar" className="rounded-full bg-muted p-2"><X className="h-5 w-5" /></button>
        </div>

        {step === "pick" ? (
          <>
            <h3 className="mb-3 font-bold">Ideas para empezar</h3>
            <div className="grid grid-cols-2 gap-3">
              {TEMPLATES.map((t) => (
                <button key={t.title} onClick={() => { const h = t.habits[0]!; up({ name: h.name, icon: h.icon, micro: h.micro, color: t.bg }); setStep("form"); }} className="flex aspect-square flex-col justify-between rounded-3xl p-4 text-left text-foreground transition-transform active:scale-95 dark:text-background" style={{ background: t.bg }}>
                  <span className="text-5xl">{t.emoji}</span>
                  <span className="font-display text-lg font-semibold">{t.title}</span>
                </button>
              ))}
            </div>
            <button onClick={() => setStep("form")} className="mt-4 w-full rounded-3xl border-2 border-dashed py-5 font-bold text-muted-foreground">✨ Crear hábito personalizado</button>
          </>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl text-4xl" style={{ background: f.color }}>{f.icon}</div>
              <input value={f.name} onChange={(e) => up({ name: e.target.value })} placeholder="Nombre del hábito" className="w-full bg-transparent text-center font-display text-2xl outline-none placeholder:text-muted-foreground" />
            </div>
            <Section title="Icono">
              <div className="grid grid-cols-8 gap-2">{ICONS.map((i) => <button key={i} onClick={() => up({ icon: i })} className={`rounded-xl p-1.5 text-2xl ${f.icon === i ? "bg-muted ring-2 ring-primary" : ""}`}>{i}</button>)}</div>
            </Section>
            <Section title="¿Por qué es importante? (El propósito)">
              <textarea value={f.purpose} onChange={(e) => up({ purpose: e.target.value })} rows={2} placeholder="Quiero hacerlo porque…" className="w-full resize-none rounded-2xl bg-muted p-3 outline-none" />
            </Section>
            <Section title="Versión mini (para días difíciles)">
              <input value={f.micro} onChange={(e) => up({ micro: e.target.value })} placeholder="Ej. solo tender la cama" className="w-full rounded-2xl bg-muted p-3 outline-none" />
            </Section>
            <Section title="Color">
              <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">{Object.keys(PALETTES).map((p) => <button key={p} onClick={() => setPal(p)} className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${pal === p ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{p}</button>)}</div>
              <div className="flex gap-3">{(PALETTES[pal] ?? []).map((c) => <button key={c} onClick={() => up({ color: c })} aria-label={c} className={`h-10 w-10 rounded-full ${f.color === c ? "ring-4 ring-primary ring-offset-2 ring-offset-background" : ""}`} style={{ background: c }} />)}</div>
            </Section>
            <Section title="Momento del día">
              <div className="grid grid-cols-4 gap-2">{([["morning", "Mañana"], ["afternoon", "Tarde"], ["evening", "Noche"], ["anytime", "Cuando sea"]] as const).map(([k, l]) => <button key={k} onClick={() => up({ period: k, time: k === "morning" ? "07:00" : k === "afternoon" ? "14:00" : k === "evening" ? "20:00" : f.time })} className={`rounded-2xl py-2 text-xs font-bold ${f.period === k ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{l}</button>)}</div>
              {f.period !== "anytime" && <input type="time" value={f.time} onChange={(e) => up({ time: e.target.value })} className="mt-2 w-full rounded-2xl bg-muted p-3 outline-none" />}
            </Section>
            <Section title="Frecuencia">
              <div className="flex justify-between">{DAYS.map((d, i) => { const on = f.days.includes(i); return <button key={i} onClick={() => up({ days: on ? f.days.filter((x) => x !== i) : [...f.days, i] })} className={`h-10 w-10 rounded-full text-sm font-bold ${on ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{d}</button>; })}</div>
            </Section>
            <div className="card-soft divide-y">
              <Row label="🔔 Recordatorio" checked={f.reminder} onChange={(v) => up({ reminder: v })} />
              <Row label="❤️ Sincronizar con Apple Health" checked={f.health} onChange={(v) => up({ health: v })} />
            </div>
            <button disabled={!f.name.trim() || !f.days.length} onClick={save} className="w-full rounded-3xl bg-primary py-4 font-bold text-primary-foreground shadow-fab disabled:opacity-40">Guardar hábito</button>
          </div>
        )}
      </div>
    </div>
  );
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><p className="mb-2 text-sm font-bold text-muted-foreground">{title}</p>{children}</div>;
}
function Row({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="flex items-center justify-between p-4 font-semibold">{label}<Switch checked={checked} onCheckedChange={onChange} /></label>;
}
