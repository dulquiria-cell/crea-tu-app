import { dateKey, type Habit } from "./store";
import { supabase } from "@/integrations/supabase/client";

const NOTIFIED_KEY = "almadiaria-notified-reminders";
const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined)?.trim() || "BEiX9i4BssJ7tbK6mclyHhdBDYlueGXcNyAemL5V0J8VrLMaDxlSMIeEDzUze1BLRWlCWZOS6O1AcWcKCIYVD1I";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export type PushSubscribeResult = { ok: boolean; detail: string };

/** Registra este dispositivo para recibir Web Push incluso con la pantalla bloqueada. */
export async function subscribeToPushDetailed(userId?: string | null): Promise<PushSubscribeResult> {
  if (!userId) return { ok: false, detail: "Inicia sesión para recibir notificaciones con pantalla bloqueada." };
  if (!VAPID_PUBLIC_KEY) return { ok: false, detail: "Falta la llave pública de notificaciones." };
  if (typeof window === "undefined" || !("Notification" in window)) {
    return { ok: false, detail: "En iPhone, abre AlmaDiaria desde el ícono de tu pantalla de inicio (no desde Safari)." };
  }
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return { ok: false, detail: "Este navegador no soporta Push. En iPhone debes usar el ícono de pantalla de inicio (iOS 16.4+)." };
  }
  const perm = getNotificationPermission();
  if (perm !== "granted") {
    return { ok: false, detail: perm === "denied" ? "Permiso bloqueado en los ajustes del navegador/iPhone." : "Falta aceptar el permiso de notificaciones." };
  }

  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
      });
    }
    const json = sub.toJSON();
    const endpoint = json.endpoint;
    const p256dh = json.keys?.["p256dh"];
    const auth = json.keys?.["auth"];
    if (!endpoint || !p256dh || !auth) return { ok: false, detail: "El teléfono no entregó una suscripción válida." };

    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Mexico_City";
    const { error } = await (supabase.from as unknown as (table: string) => {
      upsert: (row: Record<string, unknown>, opts: { onConflict: string }) => Promise<{ error: { message?: string } | null }>;
    })("push_subscriptions").upsert(
      { user_id: userId, endpoint, p256dh, auth, timezone },
      { onConflict: "endpoint" },
    );
    if (error) {
      return { ok: false, detail: `No se pudo guardar en Supabase: ${error.message || "error de permiso"}` };
    }
    return { ok: true, detail: "Listo: este celular ya quedó registrado para recibir avisos con pantalla bloqueada." };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, detail: `Error al registrar: ${msg}` };
  }
}

export async function subscribeToPush(userId?: string | null): Promise<boolean> {
  const res = await subscribeToPushDetailed(userId);
  return res.ok;
}

export type ReminderPermissionState = "granted" | "denied" | "default" | "unsupported";

export function getNotificationPermission(): ReminderPermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<ReminderPermissionState> {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  try {
    return await Notification.requestPermission();
  } catch {
    return getNotificationPermission();
  }
}

function getNotifiedSet(): Set<string> {
  try {
    const raw = window.localStorage.getItem(NOTIFIED_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function markNotified(id: string) {
  try {
    const set = getNotifiedSet();
    set.add(id);
    // Keep only recent entries so storage stays tiny.
    const next = [...set].slice(-100);
    window.localStorage.setItem(NOTIFIED_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export async function sendHabitNotification(habit: Habit) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  const title = `${habit.icon} ${habit.name}`;
  const options: NotificationOptions = {
    body: habit.purpose || "Es momento de tu hábito en AlmaDiaria 🌱",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: `habit-${habit.id}`,
  };

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(title, options);
      return;
    }
  } catch {
    // Fall back to standard Notification API
  }

  try {
    new Notification(title, options);
  } catch {
    // Browser blocked notification creation
  }
}

/** Revisa los hábitos pendientes de hoy cuya hora coincida con la hora actual y lanza su recordatorio. */
export function checkDueReminders(habits: Habit[]) {
  if (typeof window === "undefined" || getNotificationPermission() !== "granted") return;
  const now = new Date();
  const today = dateKey(now);
  const dow = now.getDay();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const currentTime = `${hh}:${mm}`;
  const notified = getNotifiedSet();

  for (const h of habits) {
    if (!h.reminder || !h.time) continue;
    if (!h.days.includes(dow)) continue;
    if (h.endDate && today > h.endDate) continue;
    if (h.completions.includes(today)) continue;
    if (h.time !== currentTime) continue;

    const key = `${today}:${h.id}:${h.time}`;
    if (notified.has(key)) continue;
    markNotified(key);
    void sendHabitNotification(h);
  }
}
