import { createFileRoute, Link } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { Pencil, Cloud, LogOut, RefreshCw, Sparkles, Plus, Bell } from 'lucide-react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/app/BottomNav';
import { ColorPicker } from '@/components/app/ColorPicker';
import { MoodFace } from '@/components/app/MoodCheckin';
import { MOODS, dateKey, useStore } from '@/lib/store';
import { AVATARS, colorValue } from '@/lib/personalization';
import { COMPANIONS, companionImage, pickEmoji } from '@/lib/companions';
import { requestNotificationPermission, subscribeToPushDetailed } from '@/lib/notifications';
export const Route = createFileRoute('/settings')({
  head: () => ({ meta: [{ title: 'Ajustes · AlmaDiaria' }, { name: 'description', content: 'Tu perfil, ánimo, colores y cuenta personal.' }, { property: 'og:title', content: 'Ajustes · AlmaDiaria' }, { property: 'og:description', content: 'Tu perfil, ánimo, colores y cuenta personal.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }), component: Settings,
});
const WD = ['D','L','M','M','J','V','S'];
function Settings() {
  const { name,avatar,avatarBg,moods,quote,dark,accent,background,celebrations,companion,companionName,set,user,signOut,syncStatus,syncError,retrySync,setMood } = useStore();
  const [editQ,setEditQ] = useState(false); const [avatars,setAvatars] = useState(false); const [moodOpen,setMoodOpen] = useState(false); const [customOpen,setCustomOpen] = useState(false);
  const [pushStatus, setPushStatus] = useState<string>('');
  const nameRef = useRef<HTMLInputElement>(null);
  const week = Array.from({ length:7 },(_,i) => { const d=new Date(); d.setDate(d.getDate()-6+i); return d; });
  return <Screen title="Mi espacio" subtitle="Hecho a tu manera">
    <div className="mb-6 flex items-center gap-4">
      <Button
        variant="ghost"
        aria-label="Cambiar avatar y color de fondo"
        className={`h-20 w-20 shrink-0 rounded-full p-0 text-5xl ${avatarBg ? '' : 'bg-warm'}`}
        style={avatarBg ? { background: colorValue(avatarBg) } : undefined}
        onClick={() => setAvatars(!avatars)}
      >
        {avatar}
      </Button>
      <div className="min-w-0 flex-1">
        <input
          ref={nameRef}
          aria-label="Nombre"
          placeholder="Tu nombre"
          value={name}
          onChange={e => set({ name:e.target.value })}
          className="w-full bg-transparent font-display text-2xl outline-none"
        />
        <p className="mt-1 text-xs text-muted-foreground">Un día a la vez 🌱</p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Editar nombre"
        className="shrink-0 rounded-full text-muted-foreground hover:text-foreground"
        onClick={() => { nameRef.current?.focus(); nameRef.current?.select(); }}
      >
        <Pencil className="h-4 w-4" />
      </Button>
    </div>
    {avatars && (
      <div className="mb-6 space-y-4 rounded-3xl bg-card p-4 shadow-sm">
        <div className="grid grid-cols-8 gap-1">
          {AVATARS.map(a => <Button key={a} variant={a === avatar ? 'secondary' : 'ghost'} className="h-10 w-full p-0 text-2xl" aria-label={`Avatar ${a}`} onClick={() => set({ avatar:a })}>{a}</Button>)}
          <Button variant="secondary" className="h-10 w-full p-0" aria-label="Elegir cualquier emoji" onClick={() => setCustomOpen(!customOpen)}><Plus /></Button>
        </div>
        {customOpen && <label className="block text-sm font-semibold">Escribe o pega cualquier emoji (usa el teclado de emojis de tu celular)<input autoFocus aria-label="Emoji personalizado" inputMode="text" placeholder="😊" value="" onChange={e => { const em = pickEmoji(e.target.value); if (em) { set({ avatar: em }); setCustomOpen(false); } else toast.error('Elige un emoji, no texto.'); }} className="mt-2 h-14 w-full rounded-2xl border bg-background text-center text-3xl outline-none focus:ring-2 focus:ring-ring" /></label>}
        <div className="border-t pt-4">
          <p className="mb-3 text-xs font-bold text-muted-foreground">Color de fondo del emoji</p>
          <ColorPicker value={avatarBg ?? 'peach'} onChange={nextBg => set({ avatarBg: nextBg })} />
        </div>
      </div>
    )}
    <section className="mb-6 border-y py-5"><div className="mb-3 flex items-center gap-2"><Cloud className="h-5 w-5 text-primary" /><h2 className="text-lg">Mi cuenta</h2></div>{user ? <><p className="break-all text-sm font-semibold">{user.email}</p><p role="status" className="mt-2 text-sm text-muted-foreground">{syncStatus === 'saved' ? '☁️ Todo guardado' : syncStatus === 'saving' ? 'Guardando tus cambios…' : syncStatus === 'loading' ? 'Recuperando tu espacio…' : 'No se pudo sincronizar'}</p>{syncError && <><p role="alert" className="mt-2 text-xs text-destructive">{syncError}</p><Button variant="outline" className="mt-2" onClick={retrySync}><RefreshCw />Reintentar</Button></>}<Button className="mt-4" variant="outline" onClick={async () => { try { await signOut(); } catch(e) { toast.error(e instanceof Error ? e.message : 'No se pudo cerrar sesión.'); } }}><LogOut />Cerrar sesión</Button></> : <><p className="mb-3 text-sm text-muted-foreground">Sin cuenta · avances solo en este dispositivo</p><Button asChild className="rounded-full"><Link to="/auth"><Cloud />Entrar o crear cuenta</Link></Button></>}</section>
    <section className="mb-6"><div className="mb-4 flex justify-between"><h2 className="text-lg">Mi semana emocional</h2><Button variant="ghost" size="icon" aria-label="Cambiar ánimo de hoy" onClick={() => setMoodOpen(!moodOpen)}><Pencil /></Button></div><div className="flex justify-between gap-2">{week.map(d => { const mood=MOODS.find(m => m.id === moods[dateKey(d)]); return <div key={dateKey(d)} className="flex min-w-0 flex-1 flex-col items-center gap-2"><div className="mini-mood">{mood ? <MoodFace id={mood.id} cls={mood.cls} /> : <span className="flex h-9 w-9 items-center justify-center rounded-full bg-muted">·</span>}</div><span className="text-xs font-bold text-muted-foreground">{WD[d.getDay()]}</span></div>; })}</div>{moodOpen && <div className="mt-4 flex flex-wrap gap-2">{MOODS.map(m => <Button key={m.id} variant="secondary" size="sm" onClick={() => { setMood(m.id); setMoodOpen(false); }}>{m.emoji} {m.label}</Button>)}</div>}</section>
    <section className="quote-band relative mb-6 rounded-3xl bg-warm p-5"><div className="mb-2 flex items-center justify-between"><h2 className="text-sm font-bold">Mi frase del día</h2><Button variant="ghost" size="icon" aria-label="Editar frase" onClick={() => setEditQ(!editQ)}><Pencil /></Button></div>{editQ ? <textarea aria-label="Frase personal" value={quote} onChange={e => set({ quote:e.target.value })} rows={3} className="w-full rounded-xl bg-background p-2" /> : <p className="break-words font-display text-lg">“{quote}”</p>}</section>
    <section className="mb-6"><h2 className="mb-3 text-lg">Mi compañero</h2><div className="grid grid-cols-3 gap-2">{COMPANIONS.map(c => <Button key={c.id} variant="ghost" aria-pressed={companion === c.id} onClick={() => set({ companion:c.id })} className={`flex h-16 gap-2 rounded-lg px-2 text-foreground ${companion === c.id ? 'bg-secondary text-secondary-foreground ring-1 ring-primary' : ''}`}><img src={companionImage(c.id, 0)} alt="" width={36} height={36} loading="lazy" className="h-9 w-9 shrink-0 object-contain" /><span className="text-[11px] font-bold">{c.label}</span></Button>)}</div><label className="mt-4 flex items-center justify-between gap-3 text-sm font-semibold">Su nombre<input aria-label="Nombre del compañero" maxLength={24} value={companionName} onChange={e => set({ companionName:e.target.value })} className="min-w-0 flex-1 rounded-xl border bg-card px-3 py-2 text-right outline-none" /></label></section>
    <section className="mb-6"><h2 className="mb-4 text-xl">Mis colores</h2><ColorPicker value={accent} onChange={accent => set({ accent })} /></section>
    <section className="mb-5 border-t pt-5"><h2 className="mb-3 text-lg">Ambiente</h2><div className="grid grid-cols-3 gap-3">{([['garden','Jardín'],['cloud','Nube'],['peach','Durazno'],['rose','Rosas'],['sky','Cielo'],['paper','Papel']] as const).map(([scene,label]) => <Button key={scene} variant="ghost" aria-pressed={background === scene} onClick={() => set({ background:scene })} className={`scene-tile scene-${scene} h-16 rounded-2xl ${background === scene ? 'ring-2 ring-primary' : ''}`}>{label}</Button>)}</div></section>
    <div className="divide-y border-y"><label className="flex items-center justify-between py-4 font-semibold">🌙 Modo oscuro<Switch checked={dark} onCheckedChange={dark => set({ dark })} /></label><label className="flex items-center justify-between py-4 font-semibold"><span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" />Celebrar mis avances</span><Switch checked={celebrations} onCheckedChange={celebrations => set({ celebrations })} /></label><div className="py-4"><div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 font-semibold"><Bell className="h-4 w-4 text-primary" />Notificaciones en este celular</span><Button type="button" size="sm" variant="secondary" className="rounded-full" onClick={async () => { const perm = await requestNotificationPermission(); if (perm !== 'granted') { setPushStatus(perm === 'denied' ? 'Permiso bloqueado en Ajustes del teléfono.' : 'En iPhone, instala AlmaDiaria en tu pantalla de inicio.'); return; } const res = await subscribeToPushDetailed(user?.id); setPushStatus(res.detail); if (res.ok) toast.success('¡Celular registrado!'); else toast.error(res.detail); }}>Activar</Button></div>{pushStatus && <p className="mt-2 text-xs text-muted-foreground">{pushStatus}</p>}</div></div>
  </Screen>;
}
