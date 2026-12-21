import { dateKey, type Habit } from "./store";

const NOTIFIED_KEY = "almadiaria-notified-reminders";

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
