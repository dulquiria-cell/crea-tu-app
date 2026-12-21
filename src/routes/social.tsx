import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { QrCode, ScanLine, Hand, Handshake, X, Crown, Gift } from "lucide-react";
import { toast } from "sonner";
import { Screen } from "@/components/app/BottomNav";
import { overallStreak, useStore } from "@/lib/store";
import { CHALLENGE_MODES, challengeProgress, describeChallenge, type ChallengeType } from "@/lib/challenges";

export const Route = createFileRoute("/social")({
  head: () => ({ meta: [
    { title: "Amigos · AlmaDiaria" },
    { name: "description", content: "Rachas de tus amigos, retos amistosos y ánimos, con total privacidad." },
    { property: "og:title", content: "Amigos · AlmaDiaria" },
    { property: "og:description", content: "Rachas de tus amigos, retos amistosos y ánimos, con total privacidad." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Social,
});

const CONFETTI = [
  { left: "8%", delay: "0s", color: "bg-primary" },
  { left: "18%", delay: "0.4s", color: "bg-[#f6df8c]" },
  { left: "28%", delay: "0.2s", color: "bg-emerald-300" },
  { left: "38%", delay: "0.7s", color: "bg-sky-300" },
  { left: "48%", delay: "0.1s", color: "bg-primary" },
  { left: "58%", delay: "0.5s", color: "bg-[#f6df8c]" },
  { left: "68%", delay: "0.3s", color: "bg-violet-300" },
  { left: "78%", delay: "0.8s", color: "bg-emerald-300" },
  { left: "88%", delay: "0.15s", color: "bg-[#f6df8c]" },
  { left: "94%", delay: "0.6s", color: "bg-primary" },
];

function Social() {
  const { friends, wagers, set, habits, name, avatar } = useStore();
  const [sheet, setSheet] = useState<null | "qr" | "scan" | "wager">(null);
  const [winnerModal, setWinnerModal] = useState<{ winnerName: string; prize: string } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const celebratedRef = useRef<Set<string>>(new Set());
  const [w, setW] = useState<{ friend: string; type: ChallengeType; days: number; prize: string }>({ friend: "", type: "streak", days: 10, prize: "" });

  useEffect(() => {
    for (const x of wagers) {
      const p = challengeProgress(x, habits, friends, name.trim());
      if (p.finished && !celebratedRef.current.has(x.id)) {
        celebratedRef.current.add(x.id);
        setWinnerModal({ winnerName: p.winnerName, prize: x.prize });
        break;
      }
    }
  }, [wagers, habits, friends, name]);
  const accepted = friends.filter((f) => f.status === "friend");
  const pending = friends.filter((f) => f.status === "pending");
  const respond = (id: string, ok: boolean) => set({ friends: ok ? friends.map((f) => (f.id === id ? { ...f, status: "friend" } : f)) : friends.filter((f) => f.id !== id) });
  const ranked = [...accepted, { id: "me", name: name.trim() ? `${name.trim()} (tú)` : "Tú", avatar, streak: overallStreak(habits), status: "friend" as const }].sort((a, b) => b.streak - a.streak);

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
        <button disabled={!accepted.length} onClick={() => { setW({ friend: accepted[0]?.name ?? "", type: "streak", days: 10, prize: "" }); setSheet("wager"); }} className="text-sm font-bold text-primary disabled:opacity-40">+ Nuevo</button>
      </div>
      <div className="space-y-2.5">
        {wagers.length === 0 && (
          <p className="card-soft p-5 text-center text-sm text-muted-foreground">
            {accepted.length ? "Aún no tienes retos activos. Crea el primero con + Nuevo." : "Agrega un amigo primero para crear retos amistosos."}
          </p>
        )}
        {wagers.map((x) => {
          const p = challengeProgress(x, habits, friends, name);
          const isOpen = expandedId === x.id;
          return (
            <div
              key={x.id}
              role="button"
              tabIndex={0}
              aria-expanded={isOpen}
              onClick={() => setExpandedId(isOpen ? null : x.id)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setExpandedId(isOpen ? null : x.id); } }}
              className="cursor-pointer rounded-2xl bg-warm p-3 transition-colors hover:bg-warm/80"
            >
              <div className="flex items-center gap-2.5">
                <Handshake className="h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <p className="truncate font-bold">Tú vs {x.friend}</p>
                    <span className="truncate text-[11px] font-semibold text-muted-foreground">{describeChallenge(x)}</span>
                  </div>
                </div>
                <button
                  aria-label="Eliminar"
                  onClick={(e) => { e.stopPropagation(); set({ wagers: wagers.filter((y) => y.id !== x.id) }); }}
                >
                  <X className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </div>
              <div className="mt-2 space-y-1.5 text-[11px]">
                <div>
                  <div className="mb-0.5 flex items-end justify-between font-semibold">
                    <span className="inline-flex flex-col items-center leading-none">
                      {p.leader === "me" && <Crown aria-label="Líder" className="mb-0.5 h-2.5 w-2.5 text-[#d4a017] dark:text-[#f3cb57]" strokeWidth={2.2} />}
                      <span>Tú</span>
                    </span>
                    <span>{p.myScore}{p.unit}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-background/70"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.max(4, p.myPct)}%` }} /></div>
                </div>
                <div>
                  <div className="mb-0.5 flex items-end justify-between font-semibold text-foreground/85">
                    <span className="inline-flex flex-col items-center leading-none">
                      {p.leader === "friend" && <Crown aria-label="Líder" className="mb-0.5 h-2.5 w-2.5 text-[#d4a017] dark:text-[#f3cb57]" strokeWidth={2.2} />}
                      <span>{x.friend}</span>
                    </span>
                    <span>{p.friendScore}{p.unit}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-background/70"><div className="h-full rounded-full bg-[#6e85a6] transition-all dark:bg-[#f2d675]/85" style={{ width: `${Math.max(4, p.friendPct)}%` }} /></div>
                </div>
              </div>
              {isOpen && (
                <div className="mt-2 flex items-center gap-1.5 border-t border-foreground/10 pt-2 text-xs font-semibold text-foreground/90">
                  <Gift className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>Recompensa acordada: {x.prize}</span>
                </div>
              )}
            </div>
          );
        })}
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
              <div className="space-y-3.5">
                <h3 className="text-xl font-semibold">Nuevo reto amistoso</h3>
                <select aria-label="Elegir amigo" value={w.friend} onChange={(e) => setW({ ...w, friend: e.target.value })} className="w-full rounded-2xl bg-muted p-3 outline-none">
                  {accepted.map((f) => <option key={f.id}>{f.name}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  {CHALLENGE_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setW({ ...w, type: m.id })}
                      className={`rounded-2xl p-2.5 text-left text-xs transition-colors ${w.type === m.id ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
                    >
                      <span className="block font-bold">{m.label}</span>
                      <span className={`mt-0.5 block text-[11px] ${w.type === m.id ? "opacity-90" : "text-muted-foreground"}`}>{m.short}</span>
                    </button>
                  ))}
                </div>
                <label className="block text-sm font-bold text-muted-foreground">
                  {CHALLENGE_MODES.find((m) => m.id === w.type)?.sliderLabel(w.days)}
                  <input type="range" min={1} max={50} value={w.days} onChange={(e) => setW({ ...w, days: +e.target.value })} className="mt-1.5 w-full accent-primary" />
                  <div className="flex justify-between text-[11px] font-normal"><span>1 día</span><span>50 días</span></div>
                </label>
                <input value={w.prize} onChange={(e) => setW({ ...w, prize: e.target.value })} placeholder="Premio: ej. invita un café" className="w-full rounded-2xl bg-muted p-3 outline-none" />
                <button disabled={!w.prize.trim() || !w.friend} onClick={() => { set({ wagers: [...wagers, { id: crypto.randomUUID(), friend: w.friend, type: w.type, days: w.days, goal: w.days, prize: w.prize.trim() }] }); setSheet(null); }} className="w-full rounded-3xl bg-primary py-3.5 font-bold text-primary-foreground disabled:opacity-40">Crear reto</button>
              </div>
            )}
          </div>
        </div>
      )}
      {winnerModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ganador del reto"
          onClick={() => setWinnerModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-foreground/40 p-6 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm overflow-hidden rounded-[2rem] bg-background p-7 text-center shadow-2xl animate-in zoom-in-95 duration-200"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {CONFETTI.map((c, idx) => (
                <span key={idx} className={`confetti-piece ${c.color}`} style={{ left: c.left, animationDelay: c.delay }} />
              ))}
            </div>
            <div className="relative z-10">
              <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#f6df8c]/35 text-[#e6b830]">
                <Crown className="h-7 w-7" />
              </span>
              <h3 className="font-display text-xl leading-snug">
                {winnerModal.winnerName ? `¡Felicidades ${winnerModal.winnerName}, eres el ganador del reto entre amigos!` : "¡Felicidades, eres el ganador del reto entre amigos!"}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">Por muchos logros más!</p>
              <p className="mt-3 inline-block rounded-full bg-warm px-3.5 py-1 text-xs font-bold">Premio: {winnerModal.prize}</p>
              <button
                type="button"
                onClick={() => setWinnerModal(null)}
                className="mt-5 w-full rounded-3xl bg-primary py-3 font-bold text-primary-foreground"
              >
                ¡Celebrar!
              </button>
            </div>
          </div>
        </div>
      )}
    </Screen>
  );
}
