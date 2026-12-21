import type { Friend } from "./store";

export type FriendInvite = {
  id: string;
  name: string;
  avatar: string;
  streak: number;
};

const FRIEND_ID_KEY = "almadiaria-friend-id";

export function getLocalFriendId(userId?: string | null): string {
  if (userId) return userId;
  if (typeof window === "undefined") return "guest";
  try {
    const existing = window.localStorage.getItem(FRIEND_ID_KEY);
    if (existing) return existing;
    const created = crypto.randomUUID();
    window.localStorage.setItem(FRIEND_ID_KEY, created);
    return created;
  } catch {
    return crypto.randomUUID();
  }
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Genera un enlace compartible con el perfil público (nunca incluye hábitos ni correo). */
export function buildFriendInviteUrl(origin: string, invite: FriendInvite): string {
  const safeName = invite.name.trim().slice(0, 40) || "Amigo";
  const payload = JSON.stringify({
    v: 1,
    id: invite.id,
    n: safeName,
    a: invite.avatar || "🌱",
    s: Math.max(0, Math.round(invite.streak)),
  });
  return `${origin}/social?add=${encodeURIComponent(toBase64Url(payload))}`;
}

/** Interpreta un QR o enlace de invitación y devuelve el perfil del amigo o null. */
export function parseFriendInvite(raw: string): FriendInvite | null {
  const text = raw.trim();
  if (!text) return null;

  let token = text;
  try {
    if (text.includes("add=")) {
      const url = new URL(text);
      const param = url.searchParams.get("add");
      if (param) token = param;
    }
  } catch {
    const match = /[?&]add=([^&\s]+)/.exec(text);
    if (match?.[1]) token = decodeURIComponent(match[1]);
  }

  try {
    const parsed = JSON.parse(fromBase64Url(decodeURIComponent(token))) as {
      id?: unknown;
      n?: unknown;
      a?: unknown;
      s?: unknown;
    };
    if (typeof parsed.id !== "string" || !parsed.id.trim()) return null;
    if (typeof parsed.n !== "string" || !parsed.n.trim()) return null;
    return {
      id: parsed.id.trim().slice(0, 80),
      name: parsed.n.trim().slice(0, 40),
      avatar: typeof parsed.a === "string" && parsed.a.trim() ? parsed.a.trim().slice(0, 8) : "🌱",
      streak: typeof parsed.s === "number" && Number.isFinite(parsed.s) ? Math.max(0, Math.round(parsed.s)) : 0,
    };
  } catch {
    return null;
  }
}

export function inviteToFriend(invite: FriendInvite): Friend {
  return {
    id: invite.id,
    name: invite.name,
    avatar: invite.avatar,
    streak: invite.streak,
    status: "pending",
  };
}
