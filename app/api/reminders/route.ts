import { db } from "@/lib/supabase";
import { pushToUser } from "@/lib/push";

// Called every minute by Supabase pg_cron (see supabase/schedule-reminders.sql).
// Finds cards that just became due, sends each user one notification, and marks them notified.
async function run(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const now = new Date().toISOString();
  const supabase = db();
  const { data, error } = await supabase
    .from("cards")
    .select("id, prompt, decks!inner(user_id, title)")
    .lte("due_at", now)
    .is("notified_at", null)
    .order("due_at")
    .limit(1000);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  type Row = { id: string; prompt: string; decks: { user_id: string; title: string } | { user_id: string; title: string }[] };
  const byUser = new Map<string, { ids: string[]; prompt: string; deck: string }>();
  for (const row of (data ?? []) as Row[]) {
    const deck = Array.isArray(row.decks) ? row.decks[0] : row.decks;
    const group = byUser.get(deck.user_id) ?? { ids: [], prompt: row.prompt, deck: deck.title };
    group.ids.push(row.id);
    byUser.set(deck.user_id, group);
  }
  if (byUser.size === 0) return Response.json({ due: 0 });

  const origin = new URL(req.url).origin;
  const results = await Promise.all(
    [...byUser].map(([userId, g]) =>
      pushToUser(
        userId,
        {
          title: g.ids.length === 1 ? `Time to review · ${g.deck}` : `${g.ids.length} cards to review`,
          body: g.prompt,
          url: "/?review=1",
          tag: "flashcards-due",
        },
        origin,
      ).catch((e) => ({ devices: 0, sent: 0, error: (e as Error).message })),
    ),
  );

  const ids = [...byUser.values()].flatMap((g) => g.ids);
  await supabase.from("cards").update({ notified_at: now }).in("id", ids);

  return Response.json({ due: ids.length, users: byUser.size, sent: results.reduce((n, r) => n + r.sent, 0) });
}

export const POST = run;
export const GET = run;
