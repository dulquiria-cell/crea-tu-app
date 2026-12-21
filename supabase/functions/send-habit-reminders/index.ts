import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

type Habit = {
  id: string;
  name: string;
  icon: string;
  purpose?: string;
  time: string | null;
  days: number[];
  endDate?: string | null;
  reminder: boolean;
  completions: string[];
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const VAPID_PUBLIC_KEY = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
const VAPID_PRIVATE_KEY = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") ?? "mailto:almadiaria@almadiaria-app.workers.dev";

function localNow(timeZone: string) {
  const now = new Date();
  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    weekday: "short",
  }).formatToParts(now);
  const map = Object.fromEntries(dateParts.map((p) => [p.type, p.value]));
  const dowMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const date = `${map.year}-${map.month}-${map.day}`;
  const hh = map.hour === "24" ? "00" : map.hour;
  const time = `${hh}:${map.minute}`;
  const dow = dowMap[map.weekday] ?? now.getDay();
  return { date, time, dow };
}

Deno.serve(async () => {
  if (!SUPABASE_URL || !SERVICE_KEY || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    return new Response(JSON.stringify({ error: "Missing env secrets" }), { status: 500 });
  }
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY);
  const { data: subs, error: subErr } = await supabase
    .from("push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth, timezone");

  if (subErr || !subs?.length) {
    return new Response(JSON.stringify({ sent: 0 }), { status: 200 });
  }

  const userIds = [...new Set(subs.map((s) => s.user_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, app_state")
    .in("id", userIds);

  const byUser = new Map<string, Habit[]>();
  for (const p of profiles ?? []) {
    const state = p.app_state as { habits?: Habit[] } | null;
    if (Array.isArray(state?.habits)) byUser.set(p.id, state.habits);
  }

  let sent = 0;
  for (const sub of subs) {
    const habits = byUser.get(sub.user_id) ?? [];
    const { date, time, dow } = localNow(sub.timezone || "America/Mexico_City");
    for (const h of habits) {
      if (!h.reminder || !h.time) continue;
      if (!h.days.includes(dow)) continue;
      if (h.endDate && date > h.endDate) continue;
      if (h.completions.includes(date)) continue;
      if (h.time !== time) continue;

      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({
            title: `${h.icon} ${h.name}`,
            body: h.purpose || "Es momento de tu hábito en AlmaDiaria 🌱",
            url: "/",
            tag: `habit-${h.id}-${date}`,
          })
        );
        sent++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await supabase.from("push_subscriptions").delete().eq("id", sub.id);
        }
      }
    }
  }

  return new Response(JSON.stringify({ sent }), {
    headers: { "Content-Type": "application/json" },
  });
});
