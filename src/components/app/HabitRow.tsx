import { useState, type CSSProperties } from 'react';
import { Check, Feather, Pencil } from 'lucide-react';
import type { Habit } from '@/lib/store';
import { habitStreak, useStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { colorValue } from '@/lib/personalization';
import { HabitModal } from './HabitModal';
export function HabitRow({ h, date, heavyMode }: { h: Habit; date: string; heavyMode: boolean }) {
  const { toggle, toggleMicro, celebrations } = useStore();
  const done = h.completions.includes(date); const micro = h.useMicro?.includes(date) && h.micro;
  const [burst,setBurst] = useState(0); const [edit,setEdit] = useState(false);
  const goal = h.goal ?? 1; const progress = done ? goal : h.progress?.[date] ?? 0;
  return <>
    <div className="habit-row card-soft flex items-center gap-3 p-3.5" style={{ '--chosen-color': colorValue(h.color) } as CSSProperties}>
      <span className="swatch flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl">{h.icon}</span>
      <div className="min-w-0 flex-1"><p className={`break-words font-bold ${done ? 'text-muted-foreground line-through' : ''}`}>{micro || h.name}</p><p className="text-xs text-muted-foreground">{h.time ?? 'Cualquier hora'} · 🔥 {habitStreak(h)} {goal > 1 && `· ${progress}/${goal} ${h.unit ?? 'veces'}`} {micro && '· versión mini'}</p>
        {h.purpose && <p className="mt-1 break-words text-xs text-muted-foreground">{h.purpose}</p>}
        {heavyMode && h.micro && <Button size="sm" variant="ghost" onClick={() => toggleMicro(h.id,date)} className="mt-1 h-auto max-w-full justify-start whitespace-normal rounded-full bg-accent px-2 py-1 text-left text-[11px] text-accent-foreground"><Feather />{micro ? 'Volver a la versión completa' : `Cambiar a: ${h.micro}`}</Button>}
      </div>
      <div className="flex shrink-0 flex-col items-center gap-1"><Button variant="ghost" size="icon" aria-label={done ? `Desmarcar ${h.name}` : `Completar ${h.name}`} onClick={() => { if (!done && progress + 1 >= goal && celebrations) setBurst(b => b+1); toggle(h.id,date); }} className="relative h-10 w-10 rounded-full p-0"><span key={burst} className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${done ? 'swatch animate-pop border-transparent' : 'border-border'}`}>{done ? <Check /> : goal > 1 ? <span className="text-xs">{progress}/{goal}</span> : null}</span>{burst > 0 && done && celebrations && Array.from({ length: 10 },(_,i) => { const a=i/10*Math.PI*2; return <span key={`${burst}-${i}`} className="animate-burst pointer-events-none absolute left-1/2 top-1/2 h-2 w-2 rounded-full bg-primary" style={{ '--dx': `${Math.cos(a)*30}px`, '--dy': `${Math.sin(a)*30}px` } as CSSProperties} />; })}</Button><Button aria-label={`Editar ${h.name}`} title="Editar hábito" variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground [&_svg]:size-3" onClick={() => setEdit(true)}><Pencil /></Button></div>
    </div>{edit && <HabitModal habit={h} onClose={() => setEdit(false)} />}
  </>;
}
