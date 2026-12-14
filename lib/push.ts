import { sendNotification, type WebPushError } from "web-push";
import { db } from "./supabase";

export type PushPayload = { title: string; body: string; url: string; tag: string };

// Sends one notification to every device the user turned notifications on for.
// Devices whose subscription has expired (404/410) are removed.
export async function pushToUser(userId: string, payload: PushPayload, origin?: string) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) throw new Error("Push keys are not set (NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY).");
  // Apple rejects localhost contacts, so use the site's https address when there is one.
  const subject = process.env.VAPID_SUBJECT || (origin?.startsWith("https://") ? origin : "mailto:flashcards@example.com");

  const supabase = db();
  const { data: subs } = await supabase.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("user_id", userId);

  let sent = 0;
  const expired: string[] = [];
  await Promise.all(
    (subs ?? []).map(async (s) => {
      try {
        await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), {
          vapidDetails: { subject, publicKey, privateKey },
          TTL: 60 * 60, // drop it if the phone is unreachable for an hour
          urgency: "high",
          topic: payload.tag, // a newer reminder replaces an undelivered older one
        });
        sent++;
      } catch (e) {
        const code = (e as WebPushError).statusCode;
        if (code === 404 || code === 410) expired.push(s.id);
        else console.error("Push failed", code, (e as Error).message);
      }
    }),
  );
  if (expired.length) await supabase.from("push_subscriptions").delete().in("id", expired);
  return { devices: subs?.length ?? 0, sent };
}
