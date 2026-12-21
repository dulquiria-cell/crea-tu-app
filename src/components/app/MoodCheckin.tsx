import { useEffect, useState } from 'react';
import { useLocation } from '@tanstack/react-router';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MOODS, useStore } from '@/lib/store';
import { pickRandomQuote } from '@/lib/quotes';
export function MoodFace({ id, cls }: { id: string; cls: string }) {
  const eyes = id === 'awful' ? <path d="m28 33 7 7m0-7-7 7m17-7 7 7m0-7-7 7" /> : id === 'bad' ? <path d="M27 36q4 7 9 0m10 0q4 7 9 0" /> : id === 'poor' ? <path d="M27 37h9m10 0h9" /> : id === 'great' ? <path d="M27 36q4-7 9 0m10 0q4-7 9 0" /> : id === 'excellent' ? <><ellipse cx="31" cy="36" rx="3" ry="4" className="mood-ink" /><path d="m47 35 7-3m-7 3 7 2" /></> : <><ellipse cx="31" cy="36" rx="3" ry="4" className="mood-ink" /><ellipse cx="51" cy="36" rx="3" ry="4" className="mood-ink" /></>;
  return <span aria-hidden="true" className={`mood-face ${cls}`}><svg viewBox="0 0 82 82" className="mood-art"><circle cx="41" cy="41" r="40" fill="currentColor" /><path d="M63 10a40 40 0 0 1-53 53A40 40 0 1 0 63 10" className="mood-shade" /><g className="mood-features" fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">{eyes}{id === 'awful' ? <path d="M33 53q8-12 16 0Z" className="mood-ink" /> : id === 'bad' ? <path d="M34 54q7-9 14 0" /> : id === 'poor' ? <path d="M36 52q5-3 10 0" /> : id === 'neutral' ? <path d="M36 51h10" /> : id === 'excellent' ? <><path d="M31 48q10-5 20 0-2 17-16 8Z" className="mood-ink" /><path d="M37 55q5-4 10 0" className="mood-tongue" /></> : <path d="M33 49q8 9 16 0" />}</g>{['good','great','excellent'].includes(id) && <g className="mood-blush"><ellipse cx="23" cy="45" rx="5" ry="2.5" /><ellipse cx="59" cy="45" rx="5" ry="2.5" /></g>}{id === 'bad' && <path d="M57 42q-6 8 0 8t0-8" className="mood-tear" />}</svg></span>;
}
export function MoodCheckin() {
  const { hydrated, moods, today, setMood, set, quote, name } = useStore();
  const [dismissed, setDismissed] = useState(false);
  const [shownQuote, setShownQuote] = useState<string | null>(null);
  const path = useLocation({ select: l => l.pathname });

  useEffect(() => {
    if (!shownQuote) return;
    const t = window.setTimeout(() => setShownQuote(null), 3600);
    return () => window.clearTimeout(t);
  }, [shownQuote]);

  if (!hydrated || (moods[today] && !shownQuote) || dismissed || path === '/auth' || path === '/reset-password' || path === '/privacidad') return null;

  if (shownQuote) {
    return (
      <div
        role="status"
        aria-live="polite"
        onClick={() => setShownQuote(null)}
        className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center overflow-hidden bg-background/95 p-6 backdrop-blur-xl"
      >
        <span aria-hidden="true" className="quote-ripple-ring" />
        <span aria-hidden="true" className="quote-ripple-ring quote-ripple-ring-2" />
        <span aria-hidden="true" className="quote-ripple-ring quote-ripple-ring-3" />
        <div className="quote-breathe relative z-10 max-w-xs text-center">
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-primary/80">Para tu día</p>
          <p className="font-display text-2xl leading-snug text-foreground">“{shownQuote}”</p>
          <p className="mt-5 text-xs text-muted-foreground">Toca para continuar</p>
        </div>
      </div>
    );
  }

  const choose = (id: (typeof MOODS)[number]['id']) => {
    const nextQuote = pickRandomQuote(quote);
    setMood(id);
    set({ quote: nextQuote });
    setShownQuote(nextQuote);
  };

  return <div role="dialog" aria-modal="true" aria-label="Registro de ánimo" className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-background/95 p-4 backdrop-blur-xl"><div className="relative w-full max-w-sm text-center"><p className="text-sm font-bold text-muted-foreground">{name.trim() ? `Hola, ${name.trim()} 👋` : "Hola 👋"}</p><div className="mood-orbit"><h2 className="mood-question text-xl">¿Cómo te sientes<br />ahora?</h2>{MOODS.map(m => <Button key={m.id} aria-label={m.label} variant="ghost" className={`mood-option mood-position-${m.id} h-auto flex-col gap-2 p-0`} onClick={() => choose(m.id)}><MoodFace id={m.id} cls={m.cls} /><span className="text-sm font-semibold">{m.label}</span></Button>)}</div><p className="mb-5 text-sm text-muted-foreground">Todos tus días tienen un lugar aquí.</p><Button variant="outline" size="icon" className="rounded-full" aria-label="Ahora no" onClick={() => setDismissed(true)}><X /></Button></div></div>;
}
