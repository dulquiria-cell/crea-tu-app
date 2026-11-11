import { MOODS, useStore } from "@/lib/store";

export function MoodCheckin() {
  const { hydrated, moods, today, setMood, name } = useStore();
  if (!hydrated || moods[today]) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-6 backdrop-blur-xl animate-in fade-in">
      <div className="card-soft w-full max-w-sm p-7 text-center animate-in zoom-in-95">
        <p className="text-sm font-semibold text-muted-foreground">Hola, {name} 👋</p>
        <h2 className="mt-1 text-2xl font-semibold">¿Cómo te sientes ahora?</h2>
        <div className="mt-7 flex justify-between gap-2">
          {MOODS.map((m) => (
            <button key={m.id} onClick={() => setMood(m.id)} className="group flex flex-col items-center gap-2">
              <span className={`${m.cls} flex h-12 w-12 items-center justify-center rounded-full text-2xl shadow-lg transition-transform group-hover:scale-110 group-active:scale-95`}>{m.emoji}</span>
              <span className="text-[11px] font-bold text-muted-foreground">{m.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
