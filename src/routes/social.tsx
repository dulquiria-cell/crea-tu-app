import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { QrCode, ScanLine, Hand, Handshake, X } from "lucide-react";
import { toast } from "sonner";
import { Screen } from "@/components/app/BottomNav";
import { overallStreak, useStore } from "@/lib/store";

export const Route = createFileRoute("/social")({
  head: () => ({ meta: [
    { title: "Amigos · MindfulHabit" },
    { name: "description", content: "Rachas de tus amigos, retos amistosos y ánimos, con total privacidad." },
    { property: "og:title", content: "Amigos · MindfulHabit" },
    { property: "og:description", content: "Rachas de tus amigos, retos amistosos y ánimos, con total privacidad." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Social,
});

function Social() {
  const { friends, wagers, set, habits, name, avatar } = useStore();
  const [sheet, setSheet] = useState<null | "qr" | "scan" | "wager">(null);
  const [w, setW] = useState({ friend: "", goal: 10, prize: "" });
  const accepted = friends.filter((f) => f.status === "friend");
  const pending = friends.filter((f) => f.status === "pending");
  const respond = (id: string, ok: boolean) => set({ friends: ok ? friends.map((f) => (f.id === id ? { ...f, status: "friend" } : f)) : friends.filter((f) => f.id !== id) });
  const ranked = [...accepted, { id: "me", name: `${name} (tú)`, avatar, streak: overallStreak(habits), status: "friend" as const }].sort((a, b) => b.streak - a.streak);

  return (
    <Screen title="Amigos" subtitle="Juntos es más fácil">
      <div className="mb-5 grid grid-cols-2 gap-3">
        <button onClick={() => setSheet("qr")} className="card-soft flex items-center justify-center gap-2 p-4 font-bold"><QrCode className="h-5 w-5 text-primary" /> Mi código QR</button>
        <button onClick={() => setSheet("scan")} className="card-soft flex items-center justify-center gap-2 p-4 font-bold"><ScanLine className="h-5 w-5 text-primary" /> Escanear</button>
      </div>

      {pending.length > 0 && (
        <>
          <h2 className="mb-2 font-bold">Solicitudes</h2>
          {pending.map((f) => (
            <div key={f.id} className="card-soft mb-4 flex items-center gap-3 p-3">
              <span className="text-3xl">{f.avatar}</span>
              <p className="flex-1 font-bold">{f.name} <span className="block text-xs font-semibold text-muted-foreground">quiere ser tu amigo</span></p>
              <button onClick={() => respond(f.id, false)} className="rounded-full bg-muted px-3 py-1.5 text-sm font-bold">Rechazar</button>
              <button onClick={() => { respond(f.id, true); toast.success(`¡${f.name} ahora es tu amigo!`); }} className="rounded-full bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground">Aceptar</button>
            </div>
          ))}
        </>
      )}

      <h2 className="mb-2 font-bold">Rachas generales</h2>
      <p className="mb-3 text-xs text-muted-foreground">🔒 Solo se comparte el número de racha, nunca tus hábitos.</p>
      <div className="mb-6 space-y-2.5">
        {ranked.map((f, i) => (
          <div key={f.id} className="card-soft flex items-center gap-3 p-3">
            <span className="w-5 text-center font-display text-muted-foreground">{i + 1}</span>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-2xl">{f.avatar}</span>
            <p className="flex-1 font-bold">{f.name}</p>
            <span className="font-display text-lg">🔥 {f.streak}</span>
            {f.id !== "me" && <button aria-label={`Animar a ${f.name}`} onClick={() => toast(`Enviaste un empujoncito a ${f.name} 💌`)} className="rounded-full bg-accent p-2 text-accent-foreground"><Hand className="h-4 w-4" /></button>}
          </div>
        ))}
      </div>

      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-bold">Retos amistosos</h2>
        <button onClick={() => { setW({ friend: accepted[0]?.name ?? "", goal: 10, prize: "" }); setSheet("wager"); }} className="text-sm font-bold text-primary">+ Nuevo</button>
      </div>
      <div className="space-y-2.5">
        {wagers.map((x) => (
          <div key={x.id} className="flex items-center gap-3 rounded-3xl bg-warm p-4">
            <Handshake className="h-6 w-6 text-primary" />
            <p className="flex-1 text-sm"><b>Tú vs {x.friend}</b><br />El primero en llegar a {x.goal} días gana: {x.prize}</p>
            <button aria-label="Eliminar" onClick={() => set({ wagers: wagers.filter((y) => y.id !== x.id) })}><X className="h-4 w-4 text-muted-foreground" /></button>
          </div>
        ))}
      </div>

      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/30 backdrop-blur-sm" onClick={() => setSheet(null)}>
          <div className="w-full max-w-md rounded-t-[2rem] bg-background p-6 pb-10 animate-in slide-in-from-bottom" onClick={(e) => e.stopPropagation()}>
            {sheet === "qr" && (
              <div className="text-center">
                <h3 className="mb-4 text-xl font-semibold">Mi código</h3>
                <div className="mx-auto grid h-52 w-52 grid-cols-11 gap-0.5 rounded-3xl bg-card p-4">
                  {Array.from({ length: 121 }).map((_, i) => <span key={i} className={(i * 37 + (i % 7) * 13) % 3 ? "bg-foreground" : ""} />)}
                </div>
                <p className="mt-3 text-sm text-muted-foreground">Pide a tus amigos que lo escaneen</p>
              </div>
            )}
            {sheet === "scan" && (
              <div className="text-center">
                <h3 className="mb-4 text-xl font-semibold">Escanear código</h3>
                <div className="relative mx-auto h-56 w-56 overflow-hidden rounded-3xl bg-foreground/90">
                  <div className="absolute inset-6 rounded-2xl border-4 border-primary" />
                  <div className="absolute inset-x-6 top-1/2 h-0.5 animate-pulse bg-primary" />
                </div>
                <button onClick={() => { set({ friends: [...friends, { id: crypto.randomUUID(), name: "Valeria", avatar: "🦄", streak: 5, status: "pending" }] }); setSheet(null); toast("Nueva solicitud de Valeria"); }} className="mt-4 rounded-full bg-primary px-5 py-2.5 font-bold text-primary-foreground">Simular escaneo</button>
              </div>
            )}
            {sheet === "wager" && (
              <div className="space-y-3">
                <h3 className="text-xl font-semibold">Contrato de hábito</h3>
                <select value={w.friend} onChange={(e) => setW({ ...w, friend: e.target.value })} className="w-full rounded-2xl bg-muted p-3 outline-none">
                  {accepted.map((f) => <option key={f.id}>{f.name}</option>)}
                </select>
                <label className="block text-sm font-bold text-muted-foreground">Primero en llegar a {w.goal} días de racha
                  <input type="range" min={3} max={60} value={w.goal} onChange={(e) => setW({ ...w, goal: +e.target.value })} className="w-full accent-primary" />
                </label>
                <input value={w.prize} onChange={(e) => setW({ ...w, prize: e.target.value })} placeholder="…invita una Coca-Cola" className="w-full rounded-2xl bg-muted p-3 outline-none" />
                <button disabled={!w.prize || !w.friend} onClick={() => { set({ wagers: [...wagers, { id: crypto.randomUUID(), ...w }] }); setSheet(null); }} className="w-full rounded-3xl bg-primary py-3.5 font-bold text-primary-foreground disabled:opacity-40">Crear reto</button>
              </div>
            )}
          </div>
        </div>
      )}
    </Screen>
  );
}
