import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { QrCode, ScanLine, Hand, Handshake, X, Crown, Gift, Copy, Share2, Link2, UserMinus } from "lucide-react";
import { toast } from "sonner";
import { Screen } from "@/components/app/BottomNav";
import { QrScanner } from "@/components/app/QrScanner";
import { overallStreak, useStore, type Friend, type Wager } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { colorValue } from "@/lib/personalization";
import { CHALLENGE_MODES, challengeProgress, computeMyChallengeScore, describeChallenge, type ChallengeType } from "@/lib/challenges";
import {
  createSharedChallenge,
  deleteSharedChallenge,
  deleteSharedChallengesWithFriend,
  fetchMyChallenges,
  isUuid,
  updateChallengeScore,
} from "@/lib/shared-challenges";
import { buildFriendInviteUrl, getLocalFriendId, inviteToFriend, parseFriendInvite } from "@/lib/friend-invite";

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
  const { friends, wagers, set, habits, name, avatar, avatarBg, user, hydrated } = useStore();
  const [sheet, setSheet] = useState<null | "qr" | "scan" | "wager">(null);
  const [winnerModal, setWinnerModal] = useState<{ winnerName: string; prize: string } | null>(null);
  const [removeFriendTarget, setRemoveFriendTarget] = useState<Friend | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [pasteLink, setPasteLink] = useState("");
  const celebratedRef = useRef<Set<string>>(new Set());
  const handledUrlRef = useRef(false);
  const [w, setW] = useState<{ friend: string; type: ChallengeType; days: number; prize: string }>({ friend: "", type: "streak", days: 10, prize: "" });

  const myStreak = overallStreak(habits);
  const myId = useMemo(() => getLocalFriendId(user?.id), [user?.id]);
  const inviteUrl = useMemo(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://almadiaria.almadiaria-app.workers.dev";
    return buildFriendInviteUrl(origin, {
      id: myId,
      name: name.trim() || "Amigo",
      avatar,
      streak: myStreak,
    });
  }, [myId, name, avatar, myStreak]);

  useEffect(() => {
    if (sheet !== "qr") return;
    let active = true;
    QRCode.toDataURL(inviteUrl, { width: 260, margin: 1, color: { dark: "#1f1c24", light: "#ffffff" } })
      .then((url) => { if (active) setQrDataUrl(url); })
      .catch(() => { if (active) setQrDataUrl(""); });
    return () => { active = false; };
  }, [sheet, inviteUrl]);

  const addFromRaw = useCallback((raw: string) => {
    const invite = parseFriendInvite(raw);
    if (!invite) {
      toast.error("Ese código o enlace no es de AlmaDiaria.");
      return false;
    }
    if (invite.id === myId) {
      toast("Ese es tu propio perfil 😊");
      return false;
    }
    if (friends.some((f) => f.id === invite.id)) {
      toast(`${invite.name} ya está en tu lista de amigos.`);
      setSheet(null);
      return true;
    }
    set({ friends: [...friends, inviteToFriend(invite)] });
    setSheet(null);
    setPasteLink("");
    toast.success(`Nueva solicitud de ${invite.name} ${invite.avatar}`);
    return true;
  }, [friends, myId, set]);

  useEffect(() => {
    if (!hydrated || handledUrlRef.current || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const addParam = params.get("add");
    if (!addParam) return;
    handledUrlRef.current = true;
    addFromRaw(window.location.href);
    params.delete("add");
    const nextSearch = params.toString();
    const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
    window.history.replaceState({}, "", cleanUrl);
  }, [hydrated, addFromRaw]);

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      toast.success("Enlace copiado para compartir");
    } catch {
      toast.error("No pudimos copiar el enlace. Mantén presionado para copiarlo.");
    }
  };

  const shareInvite = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: "Agrégate en AlmaDiaria",
          text: `${name.trim() || "Te invito"} a compartir rachas y retos amistosos en AlmaDiaria 🌱`,
          url: inviteUrl,
        });
        return;
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return;
      }
    }
    await copyInvite();
  };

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
  const friendsRef = useRef(friends);
  friendsRef.current = friends;

  // Actualiza automáticamente nombre y avatar de amigos desde Supabase (si la función SQL ya existe).
  useEffect(() => {
    if (!hydrated || !friends.length) return;
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const refreshFriends = async () => {
      const current = friendsRef.current;
      const ids = current.map((f) => f.id).filter((id) => uuidRe.test(id));
      if (!ids.length) return;
      const { data, error } = await (supabase.rpc as unknown as (
        fn: string,
        args: { friend_ids: string[] },
      ) => Promise<{ data: { id: string; display_name: string; avatar: string }[] | null; error: unknown }>)(
        "get_friend_profiles",
        { friend_ids: ids },
      );
      if (error || !data?.length) return;
      const byId = new Map(data.map((row) => [row.id, row]));
      let changed = false;
      const updated = current.map((f) => {
        const live = byId.get(f.id);
        if (!live) return f;
        const nextName = live.display_name?.trim() || f.name;
        const nextAvatar = live.avatar?.trim() || f.avatar;
        if (nextName === f.name && nextAvatar === f.avatar) return f;
        changed = true;
        return { ...f, name: nextName, avatar: nextAvatar };
      });
      if (changed) set({ friends: updated });
    };
    void refreshFriends();
    const timer = window.setInterval(() => { void refreshFriends(); }, 15000);
    window.addEventListener("focus", refreshFriends);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshFriends);
    };
  }, [hydrated, friends.length, set]);

  const wagersRef = useRef(wagers);
  wagersRef.current = wagers;
  const habitsRef = useRef(habits);
  habitsRef.current = habits;

  // Sincroniza retos compartidos (invitaciones, aceptaciones y puntajes reales desde accepted_at).
  useEffect(() => {
    if (!hydrated || !user?.id) return;
    let active = true;
    const syncChallenges = async () => {
      const rows = await fetchMyChallenges(user.id);
      if (!active || !rows.length) return;
      const mapped: Wager[] = [];
      for (const row of rows) {
        if (row.status === "rejected") continue;
        const isCreator = row.creator_id === user.id;
        const friendId = isCreator ? row.opponent_id : row.creator_id;
        const friendName = isCreator ? row.opponent_name : row.creator_name;
        const opponentScore = isCreator ? row.opponent_score : row.creator_score;
        if (row.status === "accepted" && row.accepted_at) {
          const myLiveScore = computeMyChallengeScore(row.type, row.days, habitsRef.current, row.accepted_at);
          const storedMine = isCreator ? row.creator_score : row.opponent_score;
          if (myLiveScore !== storedMine) {
            void updateChallengeScore(row.id, isCreator, myLiveScore);
          }
        }
        mapped.push({
          id: row.id,
          friend: friendName,
          friendId,
          type: row.type,
          days: row.days,
          goal: row.days,
          prize: row.prize,
          status: row.status,
          startedAt: row.accepted_at,
          opponentScore,
        });
      }
      const remoteIds = new Set(rows.map((r) => r.id));
      const localsOnly = wagersRef.current.filter((w) => !remoteIds.has(w.id) && !isUuid(w.id));
      const next = [...mapped, ...localsOnly];
      if (JSON.stringify(next) !== JSON.stringify(wagersRef.current)) {
        set({ wagers: next });
      }
    };
    void syncChallenges();
    const timer = window.setInterval(() => { void syncChallenges(); }, 15000);
    window.addEventListener("focus", syncChallenges);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", syncChallenges);
    };
  }, [hydrated, user?.id, habits.length, set]);

  const confirmRemoveFriend = async () => {
    if (!removeFriendTarget) return;
    const target = removeFriendTarget;
    setRemoveFriendTarget(null);
    const nextFriends = friends.filter((f) => f.id !== target.id);
    const nextWagers = wagers.filter((x) => x.friendId !== target.id && x.friend !== target.name);
    set({ friends: nextFriends, wagers: nextWagers });
    if (user?.id && isUuid(target.id)) {
      await deleteSharedChallengesWithFriend(user.id, target.id);
    }
    toast(`Eliminaste a ${target.name} de tu lista de amigos.`);
  };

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
            <span
              className={`flex h-11 w-11 items-center justify-center rounded-full text-2xl ${f.id === "me" && avatarBg ? "" : "bg-muted"}`}
              style={f.id === "me" && avatarBg ? { background: colorValue(avatarBg) } : undefined}
            >
              {f.avatar}
            </span>
            <p className="flex-1 font-bold">{f.name}</p>
            <span className="font-display text-lg">🔥 {f.streak}</span>
            {f.id !== "me" && (
              <div className="flex items-center gap-1.5">
                <button aria-label={`Animar a ${f.name}`} onClick={() => toast(`Enviaste un empujoncito a ${f.name} 💌`)} className="rounded-full bg-accent p-2 text-accent-foreground"><Hand className="h-4 w-4" /></button>
                <button aria-label={`Eliminar a ${f.name}`} onClick={() => setRemoveFriendTarget(f)} className="rounded-full bg-muted p-2 text-muted-foreground hover:text-destructive"><UserMinus className="h-4 w-4" /></button>
              </div>
            )}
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
                    <span className="truncate text-[11px] font-semibold text-muted-foreground">
                      {x.status === "pending" ? "Esperando respuesta…" : describeChallenge(x)}
                    </span>
                  </div>
                </div>
                <button
                  aria-label="Eliminar"
                  onClick={(e) => {
                    e.stopPropagation();
                    set({ wagers: wagers.filter((y) => y.id !== x.id) });
                    if (isUuid(x.id)) void deleteSharedChallenge(x.id);
                  }}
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
                <h3 className="mb-1 text-xl font-semibold">Mi código</h3>
                <p className="mb-4 text-xs text-muted-foreground">Solo comparte tu nombre, avatar y racha actual.</p>
                <div className="mx-auto flex h-56 w-56 items-center justify-center rounded-3xl bg-white p-3 shadow-sm">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="Tu código QR de AlmaDiaria" className="h-full w-full rounded-xl object-contain" />
                  ) : (
                    <p className="text-xs text-muted-foreground">Generando código…</p>
                  )}
                </div>
                <p className="mt-3 text-sm text-muted-foreground">Pide a tus amigos que lo escaneen o envíales tu enlace</p>
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button type="button" onClick={shareInvite} className="flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground">
                    <Share2 className="h-4 w-4" /> Compartir
                  </button>
                  <button type="button" onClick={copyInvite} className="flex items-center justify-center gap-2 rounded-full bg-muted px-4 py-2.5 text-sm font-bold text-foreground">
                    <Copy className="h-4 w-4" /> Copiar enlace
                  </button>
                </div>
              </div>
            )}
            {sheet === "scan" && (
              <div className="text-center">
                <h3 className="mb-4 text-xl font-semibold">Escanear código</h3>
                <QrScanner onScan={(val) => { addFromRaw(val); }} />
                <p className="mt-3 text-xs text-muted-foreground">Apunta la cámara al código QR de tu amigo</p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addFromRaw(pasteLink);
                  }}
                  className="mt-4 flex items-center gap-2"
                >
                  <div className="relative flex-1">
                    <Link2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <input
                      value={pasteLink}
                      onChange={(e) => setPasteLink(e.target.value)}
                      placeholder="O pega el enlace de tu amigo"
                      aria-label="Enlace de invitación de tu amigo"
                      className="h-10 w-full rounded-full bg-muted pl-9 pr-3 text-sm outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!pasteLink.trim()}
                    className="h-10 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-40"
                  >
                    Agregar
                  </button>
                </form>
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
                <button
                  disabled={!w.prize.trim() || !w.friend}
                  onClick={async () => {
                    const targetFriend = accepted.find((f) => f.name === w.friend);
                    const prize = w.prize.trim();
                    if (user?.id && targetFriend && isUuid(targetFriend.id)) {
                      const created = await createSharedChallenge({
                        creatorId: user.id,
                        creatorName: name.trim() || "Amigo",
                        opponentId: targetFriend.id,
                        opponentName: targetFriend.name,
                        type: w.type,
                        days: w.days,
                        prize,
                      });
                      if (created) {
                        set({
                          wagers: [
                            ...wagers,
                            {
                              id: created.id,
                              friend: targetFriend.name,
                              friendId: targetFriend.id,
                              type: w.type,
                              days: w.days,
                              goal: w.days,
                              prize,
                              status: "pending",
                              startedAt: null,
                              opponentScore: 0,
                            },
                          ],
                        });
                        setSheet(null);
                        toast.success(`Invitación enviada a ${targetFriend.name}. El reto inicia cuando la acepte.`);
                        return;
                      }
                    }
                    set({
                      wagers: [
                        ...wagers,
                        {
                          id: crypto.randomUUID(),
                          friend: w.friend,
                          friendId: targetFriend?.id,
                          type: w.type,
                          days: w.days,
                          goal: w.days,
                          prize,
                          status: "accepted",
                          startedAt: new Date().toISOString().slice(0, 10),
                          opponentScore: 0,
                        },
                      ],
                    });
                    setSheet(null);
                  }}
                  className="w-full rounded-3xl bg-primary py-3.5 font-bold text-primary-foreground disabled:opacity-40"
                >
                  Enviar invitación de reto
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {removeFriendTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Eliminar amigo"
          onClick={() => setRemoveFriendTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-6 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-background p-6 text-center shadow-xl"
          >
            <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-2xl">
              {removeFriendTarget.avatar}
            </span>
            <h3 className="font-display text-lg">
              ¿Estás seguro que deseas eliminar a {removeFriendTarget.name}?
            </h3>
            <p className="mt-2 text-xs text-muted-foreground">
              También se eliminarán los retos activos o pendientes con esta persona.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setRemoveFriendTarget(null)}
                className="rounded-full bg-muted py-2.5 text-sm font-bold text-foreground"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => { void confirmRemoveFriend(); }}
                className="rounded-full bg-destructive py-2.5 text-sm font-bold text-destructive-foreground"
              >
                Eliminar
              </button>
            </div>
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
