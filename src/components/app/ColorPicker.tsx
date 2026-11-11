import { Check } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PALETTES, colorValue } from '@/lib/personalization';

export function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  const [palette, setPalette] = useState('Macarrón');
  return <div>
    <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">{Object.keys(PALETTES).map(p => <Button key={p} variant={p === palette ? 'default' : 'secondary'} size="sm" className="shrink-0 rounded-full" onClick={() => setPalette(p)}>{p}</Button>)}</div>
    <div className="grid grid-cols-8 gap-2">{PALETTES[palette]?.map(c => <Button key={c} size="icon" variant="ghost" aria-label={`Color ${c}`} aria-pressed={value === c} title={c} className={`swatch h-9 w-full rounded-full ${value === c ? 'ring-2 ring-foreground ring-offset-2 ring-offset-background' : ''}`} style={{ '--chosen-color': colorValue(c) } as React.CSSProperties} onClick={() => onChange(c)}>{value === c && <Check />}</Button>)}</div>
    <label className="mt-4 flex items-center justify-between text-sm font-semibold">Color personalizado<input aria-label="Color personalizado" type="color" value={value.startsWith('#') ? value : '#ff8596'} onChange={e => onChange(e.target.value)} className="h-9 w-12 cursor-pointer rounded-lg border-0 bg-transparent" /></label>
  </div>;
}