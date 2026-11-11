import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
export const Route = createFileRoute('/reset-password')({
  head: () => ({ meta: [{ title: 'Nueva contraseña · MindfulHabit' }, { name: 'description', content: 'Recupera el acceso a tu espacio personal.' }, { property: 'og:title', content: 'Nueva contraseña · MindfulHabit' }, { property: 'og:description', content: 'Recupera el acceso a tu espacio personal.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }), component: Reset,
});
function Reset() {
  const [recovery, setRecovery] = useState(false); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [message, setMessage] = useState(''); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  useEffect(() => { setRecovery(new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery'); }, []);
  return <main className="mx-auto max-w-md px-6 pt-16"><h1 className="mb-6 text-3xl">Nueva contraseña</h1>{!recovery ? <p>Abre el enlace de recuperación que recibiste por correo.</p> : done ? <p role="status">Tu contraseña se actualizó.</p> : <form className="space-y-4" onSubmit={async e => { e.preventDefault(); if (password !== confirm) { setMessage('Las contraseñas no coinciden.'); return; } setBusy(true); const { error } = await supabase.auth.updateUser({ password }); setBusy(false); if (error) setMessage(error.message); else setDone(true); }}><label className="block">Nueva contraseña<Input aria-label="Nueva contraseña" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} /></label><label className="block">Confirmar contraseña<Input aria-label="Confirmar contraseña" type="password" required value={confirm} onChange={e => setConfirm(e.target.value)} /></label><p role="alert" className="text-destructive">{message}</p><Button disabled={busy} type="submit">Guardar contraseña</Button></form>}<Button asChild variant="link" className="mt-6"><Link to="/auth">Volver a mi cuenta</Link></Button></main>;
}