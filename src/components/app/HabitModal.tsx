import { useState, type ReactNode } from 'react';
import { X, ChevronLeft, ChevronRight, Plus, Search, Trash2, CalendarDays } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ColorPicker } from './ColorPicker';
import { dateKey, useStore, type Habit } from '@/lib/store';
import { getNotificationPermission, requestNotificationPermission, subscribeToPush, type ReminderPermissionState } from '@/lib/notifications';
import { CATEGORIES, ICONS, colorValue } from '@/lib/personalization';
import { pickEmoji } from '@/lib/companions';
import { validHabit } from '@/lib/habit-rules';

const DAYS = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const IDEAS = [{ title: 'Saludable', icon: '🥑', color: 'pistachio', category: 'Salud' }, { title: 'Mini hábitos', icon: '🌱', color: 'lemon', category: 'Populares' }, { title: 'Positivo', icon: '🌈', color: 'blush', category: 'Estilo de vida' }, { title: 'Mente tranquila', icon: '🧘', color: 'ice', category: 'Tiempo' }] as const;
export function HabitModal({ onClose, habit }: { onClose: () => void; habit?: Habit }) {
  const { addHabit, updateHabit, deleteHabit, user } = useStore();
  const [step, setStep] = useState<'pick' | 'form'>(habit ? 'form' : 'pick');
  const [category, setCategory] = useState<keyof typeof CATEGORIES>('Populares');
  const [search, setSearch] = useState('');
  const [customEmojiOpen, setCustomEmojiOpen] = useState(false);
  const [notifPerm, setNotifPerm] = useState<ReminderPermissionState>(() => getNotificationPermission());
  const [calMonth, setCalMonth] = useState(() => {
    const base = habit?.endDate ? new Date(`${habit.endDate}T12:00:00`) : new Date();
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [f, setF] = useState({ name: habit?.name ?? '', icon: habit?.icon ?? '💧', purpose: habit?.purpose ?? '', micro: habit?.micro ?? '', color: habit?.color ?? 'ice', period: habit?.period ?? 'morning', time: habit?.time ?? '07:00', days: habit?.days ?? [0,1,2,3,4,5,6], endDate: habit?.endDate ?? null as string | null, reminder: habit?.reminder ?? false, health: habit?.health ?? false, goal: habit?.goal ?? 1, unit: habit?.unit ?? 'veces', kind: habit?.kind ?? 'build' });
  const up = (p: Partial<typeof f>) => setF(o => ({ ...o, ...p }));
  const templates = (search ? Object.values(CATEGORIES).flat() : CATEGORIES[category]).filter(h => h[0].toLowerCase().includes(search.toLowerCase()));
  const save = () => {
    if (!validHabit(f.name, f.days, f.goal)) return;
    const h: Habit = { ...habit, ...f, id: habit?.id ?? crypto.randomUUID(), name: f.name.trim(), time: f.period === 'anytime' ? null : f.time, createdAt: habit?.createdAt ?? dateKey(new Date()), completions: habit?.completions ?? [] };
    if (habit) updateHabit(h); else addHabit(h); onClose();
  };
  return <div role="dialog" aria-modal="true" aria-label={habit ? 'Editar hábito' : 'Nuevo hábito'} className="fixed inset-0 z-50 overflow-y-auto overflow-x-clip overscroll-x-none bg-background touch-pan-y animate-in slide-in-from-bottom duration-300"><div className="mx-auto w-full max-w-md overflow-x-clip px-5 pb-12 pt-6">
    <header className="mb-6 flex items-center justify-between"><Button size="icon" variant="secondary" className="rounded-full" aria-label="Volver" onClick={() => step === 'form' && !habit ? setStep('pick') : onClose()}><ChevronLeft /></Button><h2 className="text-xl">{habit ? 'Editar hábito' : 'Nuevo hábito'}</h2><Button size="icon" variant="secondary" className="rounded-full" aria-label="Cerrar" onClick={onClose}><X /></Button></header>
    {step === 'pick' ? <>
      <div className="mb-5"><h3 className="text-xl">Un poquito cada día</h3><p className="text-sm text-muted-foreground">¿Qué quieres cultivar?</p></div>
      <div className="mb-5 grid grid-cols-2 gap-3">{IDEAS.map(t => <Button key={t.title} variant="ghost" onClick={() => { setCategory(t.category); setSearch(''); }} className="idea-tile h-28 flex-col items-start justify-between rounded-3xl p-4" style={{ '--chosen-color': colorValue(t.color) } as React.CSSProperties}><span className="text-4xl">{t.icon}</span><span className="font-display text-lg">{t.title}</span></Button>)}</div>
      <Button onClick={() => setStep('form')} className="mb-5 h-12 w-full rounded-full"><Plus />Crear hábito personalizado</Button>
      <div className="relative mb-4"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Buscar hábitos" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar hábitos" className="pl-9" /></div>
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">{Object.keys(CATEGORIES).map(c => <Button key={c} size="sm" variant={category === c ? 'default' : 'secondary'} className="shrink-0 rounded-full" onClick={() => { setCategory(c as keyof typeof CATEGORIES); setSearch(''); }}>{c}</Button>)}</div>
      <div className="divide-y divide-border">{templates.map(([name, icon, micro]) => <div key={name} className="flex items-center gap-3 py-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-2xl">{icon}</span><span className="flex-1 font-semibold">{name}</span><Button variant="ghost" size="icon" aria-label={`Agregar ${name}`} className="rounded-full text-primary" onClick={() => { up({ name, icon, micro, kind: category === 'Dejar de…' ? 'quit' : 'build' }); setStep('form'); }}><Plus /></Button></div>)}{templates.length === 0 && <p className="py-6 text-center text-muted-foreground">No encontramos hábitos con ese nombre.</p>}</div>
    </> : <div className="space-y-6">
      <div className="flex flex-col items-center gap-3"><span className="swatch flex h-20 w-20 items-center justify-center rounded-3xl text-4xl" style={{ '--chosen-color': colorValue(f.color) } as React.CSSProperties}>{f.icon}</span><Input aria-label="Nombre del hábito" value={f.name} onChange={e => up({ name: e.target.value })} placeholder="Nombre del hábito" className="h-12 border-0 bg-transparent text-center font-display text-xl shadow-none" /></div>
      <Section title="Icono">
        <div className="grid grid-cols-8 gap-1">
          {ICONS.slice(0, 7).map(i => (
            <Button key={i} variant="ghost" aria-label={`Icono ${i}`} aria-pressed={f.icon === i} className={`h-10 w-full p-0 text-2xl ${f.icon === i ? 'bg-muted ring-2 ring-primary' : ''}`} onClick={() => { up({ icon: i }); setCustomEmojiOpen(false); }}>{i}</Button>
          ))}
          <Button
            variant="secondary"
            aria-label="Elegir emoji personalizado"
            aria-expanded={customEmojiOpen}
            className={`h-10 w-full p-0 ${!ICONS.slice(0, 7).includes(f.icon) ? 'ring-2 ring-primary' : ''}`}
            onClick={() => setCustomEmojiOpen(v => !v)}
          >
            <Plus />
          </Button>
        </div>
        {customEmojiOpen && (
          <label className="mt-3 block text-xs font-semibold text-muted-foreground">
            Escribe o pega cualquier emoji (desde tu teclado)
            <input
              autoFocus
              aria-label="Emoji personalizado para el hábito"
              inputMode="text"
              placeholder={f.icon}
              value=""
              onChange={e => {
                const em = pickEmoji(e.target.value);
                if (em) {
                  up({ icon: em });
                  setCustomEmojiOpen(false);
                } else {
                  toast.error('Elige un emoji, no texto.');
                }
              }}
              className="mt-1.5 h-12 w-full rounded-2xl border bg-card text-center text-2xl outline-none focus:ring-2 focus:ring-ring"
            />
          </label>
        )}
      </Section>
      <Section title="¿Por qué es importante? (El propósito)"><textarea aria-label="Propósito" value={f.purpose} onChange={e => up({ purpose: e.target.value })} rows={2} placeholder="Quiero hacerlo porque…" className="w-full resize-none rounded-2xl bg-muted p-3 outline-none" /></Section>
      <Section title="Versión mini (para días difíciles)"><Input aria-label="Versión mini" value={f.micro} onChange={e => up({ micro: e.target.value })} placeholder="Algo pequeñito que sí puedo hacer" /></Section>
      <Section title="Color"><ColorPicker value={f.color} onChange={color => up({ color })} /></Section>
      <Section title="Tipo de hábito"><div className="grid grid-cols-2 gap-2"><Button variant={f.kind === 'build' ? 'default' : 'secondary'} onClick={() => up({ kind: 'build' })}>Cultivar 🌱</Button><Button variant={f.kind === 'quit' ? 'default' : 'secondary'} onClick={() => up({ kind: 'quit' })}>Dejar atrás 🍃</Button></div></Section>
      <Section title="Meta diaria"><div className="grid grid-cols-[100px_1fr] gap-3"><Input aria-label="Cantidad de la meta" type="number" min={1} max={999} value={f.goal} onChange={e => up({ goal: Number(e.target.value) })} /><select aria-label="Unidad de la meta" className="rounded-lg border bg-background px-3" value={f.unit} onChange={e => up({ unit: e.target.value })}>{['veces','vasos','minutos','páginas','pasos','sesiones'].map(u => <option key={u}>{u}</option>)}</select></div></Section>
      <Section title="Momento del día"><div className="grid grid-cols-2 gap-2">{([['morning','☀️ Mañana'],['afternoon','🌤️ Tarde'],['evening','🌙 Noche'],['anytime','✨ Cuando sea']] as const).map(([k,l]) => <Button key={k} variant={f.period === k ? 'default' : 'secondary'} onClick={() => up({ period: k, time: k === 'morning' ? '07:00' : k === 'afternoon' ? '14:00' : '20:00' })}>{l}</Button>)}</div>{f.period !== 'anytime' && <div className="mt-3 grid w-full min-w-0 overflow-hidden"><Input aria-label="Horario" type="time" value={f.time} onChange={e => up({ time: e.target.value })} className="box-border h-11 w-full min-w-0 max-w-full rounded-xl bg-card px-3 [color-scheme:light] dark:[color-scheme:dark]" style={{ WebkitAppearance: 'none', width: '100%', maxWidth: '100%' }} /></div>}</Section>
      <Section title="Frecuencia">
        <div className="mb-3 flex gap-2"><Button size="sm" variant="secondary" onClick={() => up({ days: [0,1,2,3,4,5,6] })}>Todos los días</Button><Button size="sm" variant="secondary" onClick={() => up({ days: [1,2,3,4,5] })}>Entre semana</Button></div>
        <div className="grid grid-cols-7 gap-1">{DAYS.map((d,i) => <Button key={d} aria-label={d} aria-pressed={f.days.includes(i)} variant={f.days.includes(i) ? 'default' : 'secondary'} className="h-10 w-full rounded-full px-0 text-[11px]" onClick={() => up({ days: f.days.includes(i) ? f.days.filter(x => x !== i) : [...f.days,i] })}>{d}</Button>)}</div>
        <div className="mt-4">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />Terminar en…</p>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" size="sm" variant={!f.endDate ? 'default' : 'secondary'} onClick={() => up({ endDate: null })}>Nunca</Button>
            <Button
              type="button"
              size="sm"
              variant={f.endDate ? 'default' : 'secondary'}
              onClick={() => {
                if (!f.endDate) {
                  const def = new Date();
                  def.setDate(def.getDate() + 30);
                  up({ endDate: dateKey(def) });
                  setCalMonth(new Date(def.getFullYear(), def.getMonth(), 1));
                }
              }}
            >
              {f.endDate ? new Date(`${f.endDate}T12:00:00`).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Elegir fecha'}
            </Button>
          </div>
          {f.endDate && (() => {
            const dim = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 0).getDate();
            const firstDay = calMonth.getDay();
            const todayKey = dateKey(new Date());
            return (
              <div className="mt-3 rounded-2xl border bg-card p-3">
                <div className="mb-2 flex items-center justify-between">
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8 rounded-full" aria-label="Mes anterior" onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))}><ChevronLeft className="h-4 w-4" /></Button>
                  <span className="text-sm font-bold capitalize">{calMonth.toLocaleDateString('es', { month: 'long', year: 'numeric' })}</span>
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8 rounded-full" aria-label="Mes siguiente" onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))}><ChevronRight className="h-4 w-4" /></Button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-muted-foreground">
                  {['D','L','M','M','J','V','S'].map((lbl, idx) => <span key={idx}>{lbl}</span>)}
                  {Array.from({ length: firstDay }).map((_, idx) => <span key={`e-${idx}`} />)}
                  {Array.from({ length: dim }, (_, idx) => {
                    const dayNum = idx + 1;
                    const k = dateKey(new Date(calMonth.getFullYear(), calMonth.getMonth(), dayNum));
                    const selected = f.endDate === k;
                    const isPast = k < todayKey;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => up({ endDate: k })}
                        aria-label={`Terminar el ${k}`}
                        aria-pressed={selected}
                        className={`flex aspect-square items-center justify-center rounded-full text-xs font-semibold transition-colors ${selected ? 'bg-primary text-primary-foreground' : isPast ? 'text-muted-foreground/40 hover:bg-muted' : 'hover:bg-muted'}`}
                      >
                        {dayNum}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      </Section>
      <div className="divide-y divide-border">
        <label className="flex items-center justify-between py-4 font-semibold">
          🔔 Recordatorio
          <Switch
            checked={f.reminder}
            onCheckedChange={async (reminder) => {
              up({ reminder });
              if (!reminder) return;
              const perm = await requestNotificationPermission();
              setNotifPerm(perm);
              if (perm === 'granted') {
                const synced = await subscribeToPush(user?.id);
                toast.success(synced ? 'Notificaciones activadas en tu teléfono 🔔' : 'Notificaciones activadas 🔔');
              } else if (perm === 'denied') {
                toast.error('Permiso bloqueado. Actívalo en los ajustes de tu navegador.');
              } else if (perm === 'unsupported') {
                toast('En iPhone, instala AlmaDiaria en tu pantalla de inicio para recibir notificaciones.');
              }
            }}
          />
        </label>
        <p className="pb-3 text-xs text-muted-foreground">
          {!f.reminder
            ? 'Actívalo para recibir un aviso a la hora de tu hábito.'
            : notifPerm === 'granted'
              ? 'Notificaciones activadas. Te avisaremos a esta hora cuando la app esté abierta.'
              : notifPerm === 'denied'
                ? 'Permiso bloqueado en tu navegador. Actívalo en los ajustes de tu teléfono para recibir avisos.'
                : notifPerm === 'unsupported'
                  ? 'En iPhone, agrega AlmaDiaria a tu pantalla de inicio (Compartir → Agregar a inicio) para permitir notificaciones.'
                  : 'Te pediremos permiso para enviarte avisos a esta hora.'}
        </p>
      </div>
      <Button disabled={!validHabit(f.name,f.days,f.goal)} onClick={save} className="h-12 w-full rounded-full">{habit ? 'Guardar cambios' : 'Guardar hábito'}</Button>
      {habit && <Button variant="ghost" className="w-full text-destructive" onClick={() => { if (window.confirm('¿Eliminar este hábito y su historial?')) { deleteHabit(habit.id); onClose(); } }}><Trash2 />Eliminar hábito</Button>}
    </div>}
  </div></div>;
}
function Section({ title, children }: { title: string; children: ReactNode }) { return <section><h3 className="mb-3 font-sans text-sm font-bold text-muted-foreground">{title}</h3>{children}</section>; }
