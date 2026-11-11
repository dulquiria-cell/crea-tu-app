import { useState } from "react";
import { Check, Feather } from "lucide-react";
import type { Habit } from "@/lib/store";
import { habitStreak, useStore } from "@/lib/store";

export function HabitRow({ h, date, heavyMode }: { h: Habit; date: string; heavyMode: boolean }) {
  const { toggle, toggleMicro } = useStore();
  const done = h.completions.includes(date);
  const micro = h.useMicro?.includes(date) && h.micro;
  const [burst, setBurst] = useState(0);
  const click = () => { if (!done) setBurst((b) => b + 1); toggle(h.id, date); };
  return (
    <div className="card-soft flex items-center gap-3 p-3.5">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl" style={{ background: h.color }}>{h.icon}</div>
      <div className="min-w-0 flex-1">
        <p className={`truncate font-bold ${done ? "text-muted-foreground line-through" : ""}`}>{micro || h.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {h.time ?? "Cualquier hora"} · 🔥 {habitStreak(h)} {micro && "· versión mini"}
        </p>
        {heavyMode && h.micro && (
          <button onClick={() => toggleMicro(h.id, date)} className="mt-1 inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground">
            <Feather className="h-3 w-3" /> {micro ? "Volver a la versión completa" : `Cambiar a: ${h.micro}`}
          </button>
        )}
      </div>
      <button aria-label={done ? "Desmarcar" : "Completar"} onClick={click} className="relative h-10 w-10 shrink-0">
        <span key={burst} className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors ${done ? "animate-pop border-transparent" : "border-border"}`} style={done ? { background: h.color } : undefined}>
          {done && <Check className="h-5 w-5" strokeWidth={3} />}
        </span>
        {burst > 0 && done && Array.from({ length: 10 }).map((_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return <span key={`${burst}-${i}`} className="animate-burst pointer-events-none absolute left-1/2 top-1/2 h-2 w-2 rounded-full" style={{ background: i % 2 ? h.color : "var(--primary)", ["--dx" as string]: `${Math.cos(a) * 30}px`, ["--dy" as string]: `${Math.sin(a) * 30}px` }} />;
        })}
      </button>
    </div>
  );
}
