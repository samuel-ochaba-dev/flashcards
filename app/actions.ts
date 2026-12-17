"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase";
import { SESSION_COOKIE, createSessionToken } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { requireUser } from "@/lib/session";
import { getDeck } from "@/lib/data";
import { toExportJson, validateDeck } from "@/lib/format";

// Log in or create an account (form field "mode" = "login" | "signup").
export async function authenticate(_prev: string | null, form: FormData): Promise<string | null> {
  const signup = form.get("mode") === "signup";
  const nickname = String(form.get("nickname") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");

  if (!/^[a-z0-9_.-]{3,30}$/.test(nickname)) {
    return "Nicknames are 3–30 characters: letters, numbers, dots, dashes or underscores.";
  }
  if (signup && password.length < 6) return "Use at least 6 characters for your password.";

  const supabase = db();
  let user: { id: string; nickname: string };

  if (signup) {
    const { count } = await supabase.from("users").select("id", { count: "exact", head: true });
    const { data, error } = await supabase
      .from("users")
      .insert({ nickname, password_hash: await hashPassword(password) })
      .select("id, nickname")
      .single();
    if (error) {
      return error.code === "23505" ? "That nickname is taken. Try another one." : `Couldn't create the account: ${error.message}`;
    }
    user = data;
    // The very first account gets any decks made before accounts existed.
    if (count === 0) await supabase.from("decks").update({ user_id: user.id }).is("user_id", null);
  } else {
    const { data, error } = await supabase
      .from("users")
      .select("id, nickname, password_hash")
      .eq("nickname", nickname)
      .maybeSingle();
    if (error) return `Couldn't log in: ${error.message}`;
    if (!data || !(await verifyPassword(password, data.password_hash))) return "Wrong nickname or password.";
    user = data;
  }

  (await cookies()).set(SESSION_COOKIE, await createSessionToken({ id: user.id, name: user.nickname }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365, // stay logged in for a year
  });
  redirect("/");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

// Create (id = null) or update a deck. The deck ends up with exactly the cards given, in that order.
// cardIds[i] is the existing id of card i (null for new cards): those are updated in place, so their
// review schedule is kept, and only cards that actually changed are written.
export async function saveDeck(
  id: string | null,
  input: unknown,
  cardIds: (string | null)[] = [],
): Promise<{ errors: string[] }> {
  const user = await requireUser();
  const { deck, errors } = validateDeck(input);
  if (!deck) return { errors };

  const supabase = db();
  const row = { title: deck.title, description: deck.description };
  let deckId = id;
  try {
    if (!deckId) {
      // New deck: create it, then all its cards (2 round trips).
      const { data, error } = await supabase.from("decks").insert({ ...row, user_id: user.id }).select("id").single();
      if (error) throw error;
      deckId = data.id as string;
      const cards = deck.questions.map((q, i) => ({ deck_id: deckId, position: i, prompt: q.prompt, answer: q.answer }));
      const { error: cardsError } = await supabase.from("cards").insert(cards);
      if (cardsError) {
        await supabase.from("decks").delete().eq("id", deckId); // undo the half-created deck
        throw cardsError;
      }
    } else {
      // Existing deck: one read (ownership + current cards), then the writes in parallel.
      const existingId = deckId;
      const { data: current, error: readError } = await supabase
        .from("decks")
        .select("id, title, description, cards(id, position, prompt, answer)")
        .eq("id", id)
        .eq("user_id", user.id)
        .maybeSingle();
      if (readError && readError.code !== "22P02") throw readError;
      if (!current) return { errors: ["That deck doesn't exist anymore."] };

      type Old = { id: string; position: number; prompt: string; answer: string };
      const old = new Map(((current.cards ?? []) as Old[]).map((c) => [c.id, c]));
      const kept = new Set<string>();
      const changed: { id?: string; deck_id: string; position: number; prompt: string; answer: string }[] = [];
      deck.questions.forEach((q, position) => {
        const cardId = cardIds[position];
        // Only ids that really are this deck's cards, each used once; anything else is a new card.
        const prev = cardId && !kept.has(cardId) ? old.get(cardId) : undefined;
        if (prev) {
          kept.add(prev.id);
          if (prev.position === position && prev.prompt === q.prompt && prev.answer === q.answer) return; // unchanged
        }
        changed.push({ ...(prev && { id: prev.id }), deck_id: existingId, position, prompt: q.prompt, answer: q.answer });
      });
      const removed = [...old.keys()].filter((cardId) => !kept.has(cardId));
      const detailsChanged = current.title !== row.title || (current.description ?? null) !== row.description;

      const results = await Promise.all([
        // Updates existing cards by id (schedule columns untouched) and inserts new ones (defaults fill the rest).
        changed.length ? supabase.from("cards").upsert(changed, { onConflict: "id", defaultToNull: false }) : null,
        removed.length ? supabase.from("cards").delete().in("id", removed).eq("deck_id", id) : null,
        detailsChanged ? supabase.from("decks").update(row).eq("id", id).eq("user_id", user.id) : null,
      ]);
      const failed = results.find((r) => r?.error);
      if (failed?.error) throw failed.error;
    }
  } catch (e) {
    return { errors: [`Couldn't save: ${(e as { message?: string }).message ?? String(e)}`] };
  }

  revalidatePath("/", "layout");
  redirect(`/deck/${deckId}`);
}

// Quick add: saves one card at the end of the deck. Two round trips (ownership + last position, then the insert).
// It doesn't re-render the page: the caller refreshes once when it's done adding cards.
export async function addCard(deckId: string, input: { prompt: string; answer: string }): Promise<string | null> {
  const prompt = typeof input?.prompt === "string" ? input.prompt.trim() : "";
  const answer = typeof input?.answer === "string" ? input.answer.trim() : "";
  if (!prompt || !answer) return "Fill in both the question and the answer.";
  const user = await requireUser();

  const supabase = db();
  const { data: deck } = await supabase
    .from("decks")
    .select("id, cards(position)")
    .eq("id", deckId)
    .eq("user_id", user.id)
    .order("position", { referencedTable: "cards", ascending: false })
    .limit(1, { referencedTable: "cards" })
    .maybeSingle();
  if (!deck) return "That deck doesn't exist anymore.";

  const last = (deck.cards as { position: number }[] | null)?.[0]?.position ?? -1;
  const { error } = await supabase.from("cards").insert({ deck_id: deckId, position: last + 1, prompt, answer });
  return error ? `Couldn't add the card: ${error.message}` : null;
}

// The deck as JSON (same format "Paste JSON" imports), or null if it isn't yours.
export async function exportDeck(id: string): Promise<string | null> {
  const user = await requireUser();
  const data = await getDeck(id, user.id);
  if (!data) return null;
  return toExportJson({
    title: data.deck.title,
    description: data.deck.description,
    questions: data.cards.map(({ prompt, answer }) => ({ prompt, answer })),
  });
}

export async function deleteDeck(id: string) {
  const user = await requireUser();
  const { error } = await db().from("decks").delete().eq("id", id).eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidatePath("/");
}
