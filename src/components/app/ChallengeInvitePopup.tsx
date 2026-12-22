import { useEffect, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { Check, Handshake, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { dateKey, useStore } from "@/lib/store";
import { describeChallenge } from "@/lib/challenges";
import {
  fetchPendingInvites,
  respondSharedChallenge,
  type SharedChallengeRow,
} from "@/lib/shared-challenges";

export function ChallengeInvitePopup() {
  const { user, hydrated, moods, today, wagers, set } = useStore();
  const pathname = useLocation({ select: (l) => l.pathname });
  const [invites, setInvites] = useState<SharedChallengeRow[]>([]);
  const [busy, setBusy] = useState(false);

  const blockedRoute = pathname === "/auth" || pathname === "/reset-password" || pathname === "/privacidad";

  useEffect(() => {
    if (!hydrated || !user?.id || blockedRoute) return;
    let active = true;
    const load = async () => {
      const rows = await fetchPendingInvites(user.id);
      if (active) setInvites(rows);
    };
    void load();
    const timer = window.setInterval(() => { void load(); }, 20000);
    window.addEventListener("focus", load);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, [hydrated, user?.id, blockedRoute]);

  // Se muestra después de que la persona ya eligió cómo se siente hoy.
  if (!hydrated || !user?.id || blockedRoute || !moods[today] || invites.length === 0) return null;

  const invite = invites[0];
  if (!invite) return null;

  const handle = async (accept: boolean) => {
    setBusy(true);
    const acceptedAt = dateKey(new Date());
    const ok = await respondSharedChallenge(invite.id, accept, acceptedAt);
    setBusy(false);
    if (!ok) {
      toast.error("No pudimos responder al reto. Intenta de nuevo.");
      return;
    }
    setInvites((list) => list.filter((x) => x.id !== invite.id));
    if (accept) {
      const nextWager = {
        id: invite.id,
        friend: invite.creator_name || "Amigo",
        friendId: invite.creator_id,
        type: invite.type,
        days: invite.days,
        goal: invite.days,
        prize: invite.prize,
        status: "accepted" as const,
        startedAt: acceptedAt,
        opponentScore: 0,
      };
      if (!wagers.some((w) => w.id === invite.id)) {
        set({ wagers: [...wagers, nextWager] });
      }
      toast.success(`¡Aceptaste el reto con ${invite.creator_name}! El conteo empieza hoy 🎉`);
    } else {
      toast(`Rechazaste el reto de ${invite.creator_name}.`);
    }
  };

  const summary = describeChallenge({
    id: invite.id,
    friend: invite.creator_name,
    goal: invite.days,
    days: invite.days,
    type: invite.type,
    prize: invite.prize,
  });

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Invitación a reto"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4"
    >
      <div className="pointer-events-auto w-full max-w-md rounded-3xl border bg-background p-4 shadow-xl animate-in slide-in-from-bottom duration-300">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-warm text-primary">
            <Handshake className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold leading-snug">
              {invite.creator_name} te ha invitado a un nuevo reto
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {summary} · Premio: {invite.prize}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              El conteo empieza desde que aceptes.
            </p>
          </div>
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={busy}
            className="rounded-full"
            onClick={() => { void handle(false); }}
          >
            <X className="h-4 w-4" /> Rechazar
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={busy}
            className="rounded-full"
            onClick={() => { void handle(true); }}
          >
            <Check className="h-4 w-4" /> Aceptar
          </Button>
        </div>
      </div>
    </div>
  );
}
