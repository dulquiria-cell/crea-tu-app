import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Mail, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { useStore } from '@/lib/store';
import { GoogleMark } from '@/components/app/GoogleMark';

export const Route = createFileRoute('/auth')({
  head: () => ({ meta: [{ title: 'Tu cuenta · MindfulHabit' }, { name: 'description', content: 'Entra a tu espacio personal y lleva tus hábitos contigo.' }, { property: 'og:title', content: 'Tu cuenta · MindfulHabit' }, { property: 'og:description', content: 'Entra a tu espacio personal y lleva tus hábitos contigo.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  component: Auth,
});
function Auth() {
  const { user, authReady } = useStore();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [name, setName] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [show, setShow] = useState(false);
  useEffect(() => { if (authReady && user) void navigate({ to: '/', replace: true }); }, [user, authReady, navigate]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error; setNotice('Revisa tu correo para cambiar tu contraseña.');
      } else if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin, data: { display_name: name } } });
        if (error) throw error; setNotice('Revisa tu correo y confirma tu cuenta antes de iniciar sesión.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password }); if (error) throw error;
      }
    } catch (e) { setError(e instanceof Error && e.message.includes('Invalid login') ? 'El correo o la contraseña no coinciden.' : e instanceof Error ? e.message : 'No pudimos completar la solicitud.'); }
    finally { setBusy(false); }
  };
  return <main className="mx-auto max-w-md px-6 pb-12 pt-6">
    <Button asChild variant="ghost" size="icon"><Link to="/" aria-label="Volver a inicio"><ArrowLeft /></Link></Button>
    <div className="mt-5 text-center"><p className="text-sm font-bold text-primary">MindfulHabit</p><h1 className="mt-2 text-3xl">Tu pequeño espacio</h1><p className="mt-2 text-muted-foreground">Tus hábitos contigo, donde estés.</p></div>
    <div className="my-6 grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1">{(['login', 'signup'] as const).map(m => <Button key={m} variant={mode === m ? 'default' : 'ghost'} onClick={() => { setMode(m); setError(''); setNotice(''); }}>{m === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}</Button>)}</div>
    <form onSubmit={submit} className="space-y-4">
      {mode === 'signup' && <label className="block text-sm font-bold">Tu nombre<Input aria-label="Tu nombre" required value={name} onChange={e => setName(e.target.value)} autoComplete="name" className="mt-1 h-12" /></label>}
      <label className="block text-sm font-bold">Correo electrónico<Input aria-label="Correo electrónico" type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" className="mt-1 h-12" /></label>
      {mode !== 'forgot' && <label className="block text-sm font-bold">Contraseña<div className="relative mt-1"><Input aria-label="Contraseña" type={show ? 'text' : 'password'} required minLength={8} value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} className="h-12 pr-12" /><Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1.5" aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'} onClick={() => setShow(!show)}>{show ? <EyeOff /> : <Eye />}</Button></div></label>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}{notice && <p role="status" className="rounded-xl bg-accent p-4 text-sm text-accent-foreground">{notice}</p>}
      <Button disabled={busy} type="submit" className="h-12 w-full rounded-xl"><Mail />{busy ? 'Un momento…' : mode === 'signup' ? 'Crear mi cuenta' : mode === 'forgot' ? 'Enviar enlace' : 'Entrar a mi espacio'}</Button>
    </form>
    <Button variant="link" className="my-3 w-full" onClick={() => { setMode(mode === 'forgot' ? 'login' : 'forgot'); setNotice(''); setError(''); }}>{mode === 'forgot' ? 'Volver a iniciar sesión' : 'Olvidé mi contraseña'}</Button>
    <div className="mb-4 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />o<span className="h-px flex-1 bg-border" /></div>
    <Button type="button" variant="outline" disabled={busy} className="google-button mb-3 h-12 w-full rounded-xl" onClick={async () => { setError(''); setBusy(true); try { const result = await lovable.auth.signInWithOAuth('google', { redirect_uri: window.location.origin }); if (result.error) setError(result.error.message); } catch { setError('No pudimos conectar con Google. Inténtalo de nuevo.'); } finally { setBusy(false); } }}><GoogleMark />Continuar con Google</Button>
    <Button type="button" disabled={busy} className="apple-button h-12 w-full rounded-xl" onClick={async () => { setError(''); setBusy(true); try { const result = await lovable.auth.signInWithOAuth('apple', { redirect_uri: window.location.origin }); if (result.error) setError(result.error.message); } catch { setError('No pudimos conectar con Apple. Inténtalo de nuevo.'); } finally { setBusy(false); } }}>Continue with Apple</Button>
  </main>;
}