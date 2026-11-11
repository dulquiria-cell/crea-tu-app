import { useState } from 'react';
import { useLocation } from '@tanstack/react-router';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MOODS, useStore } from '@/lib/store';
export function MoodFace({ id, cls }: { id: string; cls: string }) {
  return <span className={`mood-face ${cls}`}><span className="mood-eyes">{id === 'awful' ? '× ×' : id === 'bad' ? '⌣ ⌣' : '• •'}</span><span className={`mood-mouth ${id === 'awful' || id === 'bad' ? 'sad' : id === 'neutral' ? 'neutral' : ''}`} /></span>;
}
export function MoodCheckin() {
  const { hydrated, moods, today, setMood, name } = useStore();
  const [dismissed,setDismissed] = useState(false);
  const path = useLocation({ select: l => l.pathname });
  if (!hydrated || moods[today] || dismissed || path === '/auth' || path === '/reset-password') return null;
  return <div role="dialog" aria-modal="true" aria-label="Registro de ánimo" className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 p-4 backdrop-blur-xl"><div className="relative w-full max-w-sm text-center"><p className="text-sm font-bold text-muted-foreground">Hola, {name} 👋</p><div className="mood-orbit"><h2 className="mood-question text-2xl">¿Cómo te sientes<br />ahora?</h2>{MOODS.map(m => <Button key={m.id} aria-label={m.label} variant="ghost" className={`mood-option mood-position-${m.id} h-auto flex-col gap-2 p-0`} onClick={() => setMood(m.id)}><MoodFace id={m.id} cls={m.cls} /><span className="text-sm font-semibold">{m.label}</span></Button>)}</div><p className="mb-5 text-sm text-muted-foreground">Todos tus días tienen un lugar aquí.</p><Button variant="outline" size="icon" className="rounded-full" aria-label="Ahora no" onClick={() => setDismissed(true)}><X /></Button></div></div>;
}
