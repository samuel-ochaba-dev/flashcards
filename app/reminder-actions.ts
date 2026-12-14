"use server";

import { headers } from "next/headers";
import { db } from "@/lib/supabase";
import { getUser } from "@/lib/session";
import { nextDelayMinutes, nextInterval, type Rating } from "@/lib/schedule";
import { pushToUser } from "@/lib/push";

export type DueCard = { id: string; prompt: string; answer: string; deckId: string; deckTitle: string; interval: number; dueAt: string };

type DeckJoin = { id: string; user_id: string; title: string } | { id: string; user_id: string; title: string }[];
const one = <T,>(x: T | T[]) => (Array.isArray(x) ? x[0] : x);

// Cards that are due now (up to 20) and when the next one becomes due, for the in-app popup.
export async function getDue(): Promise<{ due: DueCard[]; nextDueAt: string | null }> {
  const user = await getUser();
  if (!user) return { due: [], nextDueAt: null };
  const now = new Date().toISOString();
  const supabase = db();

  const [dueRes, nextRes] = await Promise.all([
    supabase
      .from("cards")
      .select("id, prompt, answer, interval_minutes, due_at, decks!inner(id, user_id, title)")
      .eq("decks.user_id", user.id)
      .lte("due_at", now)
      .order("due_at")
      .limit(20),
    supabase
      .from("cards")
      .select("due_at, decks!inner(user_id)")
      .eq("decks.user_id", user.id)
      .gt("due_at", now)
      .order("due_at")
      .limit(1)
      .maybeSingle(),
  ]);

  type Row = { id: string; prompt: string; answer: string; interval_minutes: number; due_at: string; decks: DeckJoin };
  const due = ((dueRes.data ?? []) as Row[]).map((c) => ({
    id: c.id,
    prompt: c.prompt,
    answer: c.answer,
    deckId: one(c.decks).id,
    deckTitle: one(c.decks).title,
    interval: c.interval_minutes,
    dueAt: c.due_at,
  }));
  return { due, nextDueAt: (nextRes.data?.due_at as string | undefined) ?? null };
}

// The card's current interval, if it belongs to the logged-in user.
async function ownedCard(cardId: string): Promise<{ interval: number } | null> {
  const user = await getUser();
  if (!user) return null;
  const { data } = await db()
    .from("cards")
    .select("interval_minutes, decks!inner(user_id)")
    .eq("id", cardId)
    .eq("decks.user_id", user.id)
    .maybeSingle();
  return data ? { interval: data.interval_minutes as number } : null;
}

// "Again / Good / Easy": schedule the next reminder automatically.
export async function reviewCard(cardId: string, rating: Rating): Promise<{ dueAt: string; interval: number } | { error: string }> {
  if (!["again", "good", "easy"].includes(rating)) return { error: "Unknown rating." };
  const card = await ownedCard(cardId);
  if (!card) return { error: "That card doesn't exist anymore." };

  const interval = nextInterval(card.interval, rating);
  const dueAt = new Date(Date.now() + nextDelayMinutes(card.interval, rating) * 60_000).toISOString();
  const { error } = await db()
    .from("cards")
    .update({ interval_minutes: interval, due_at: dueAt, notified_at: null })
    .eq("id", cardId);
  return error ? { error: error.message } : { dueAt, interval };
}

// "Remind me…": an exact time picked by the user.
export async function remindCard(cardId: string, whenIso: string): Promise<{ dueAt: string } | { error: string }> {
  const when = new Date(whenIso);
  if (Number.isNaN(when.getTime())) return { error: "That time isn't valid." };
  if (!(await ownedCard(cardId))) return { error: "That card doesn't exist anymore." };

  const dueAt = when.toISOString();
  const { error } = await db().from("cards").update({ due_at: dueAt, notified_at: null }).eq("id", cardId);
  return error ? { error: error.message } : { dueAt };
}

type BrowserSubscription = { endpoint: string; keys: { p256dh: string; auth: string } };

export async function savePushSubscription(sub: BrowserSubscription): Promise<string | null> {
  const user = await getUser();
  if (!user) return "Please log in again.";
  if (!sub?.endpoint?.startsWith("https://") || !sub.keys?.p256dh || !sub.keys?.auth) return "That subscription isn't valid.";
  const { error } = await db()
    .from("push_subscriptions")
    .upsert({ user_id: user.id, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth }, { onConflict: "endpoint" });
  return error ? error.message : null;
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  const user = await getUser();
  if (!user) return;
  await db().from("push_subscriptions").delete().eq("endpoint", endpoint).eq("user_id", user.id);
}

export async function sendTestPush(): Promise<string> {
  const user = await getUser();
  if (!user) return "Please log in again.";
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  try {
    const { devices, sent } = await pushToUser(
      user.id,
      { title: "Flashcards", body: "Notifications are working 🎉", url: "/", tag: "flashcards-test" },
      origin,
    );
    if (!devices) return "No device has notifications turned on yet.";
    return sent ? `Sent to ${sent} device${sent === 1 ? "" : "s"}.` : "Couldn't reach your device. Try turning notifications off and on.";
  } catch (e) {
    return (e as Error).message;
  }
}
