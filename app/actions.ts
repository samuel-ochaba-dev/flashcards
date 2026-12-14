"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase";
import { SESSION_COOKIE, createSessionToken } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { requireUser } from "@/lib/session";
import { getDeck, ownsDeck } from "@/lib/data";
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

// Create (id = null) or update a deck. Replaces all of the deck's cards with the ones given.
// cardIds[i] is the existing id of card i (null for new cards), so its reminder schedule is kept.
export async function saveDeck(
  id: string | null,
  input: unknown,
  cardIds: (string | null)[] = [],
): Promise<{ errors: string[] }> {
  const user = await requireUser();
  const { deck, errors } = validateDeck(input);
  if (!deck) return { errors };
  if (id && !(await ownsDeck(id, user.id))) return { errors: ["That deck doesn't exist anymore."] };

  let deckId = id;
  const supabase = db();
  const row = { title: deck.title, description: deck.description };
  try {
    if (!deckId) {
      const { data, error } = await supabase
        .from("decks")
        .insert({ ...row, user_id: user.id })
        .select("id")
        .single();
      if (error) throw error;
      deckId = data.id as string;
    }

    // Keep each existing card's reminder schedule.
    const schedule = new Map<string, { due_at: string | null; interval_minutes: number; notified_at: string | null }>();
    if (id) {
      const { data: old } = await supabase
        .from("cards")
        .select("id, due_at, interval_minutes, notified_at")
        .eq("deck_id", id);
      for (const c of old ?? []) schedule.set(c.id, { due_at: c.due_at, interval_minutes: c.interval_minutes, notified_at: c.notified_at });
    }

    // Insert the new cards first, and only then remove the old ones,
    // so a failed save never leaves a deck with its cards missing.
    const cards = deck.questions.map((q, i) => ({
      deck_id: deckId,
      position: i,
      prompt: q.prompt,
      answer: q.answer,
      ...(schedule.get(cardIds[i] ?? "") ?? {}),
    }));
    const { data: inserted, error } = await supabase.from("cards").insert(cards).select("id");
    if (error) {
      if (!id) await supabase.from("decks").delete().eq("id", deckId); // undo the half-created deck
      throw error;
    }

    if (id) {
      const keep = inserted.map((c) => c.id).join(",");
      const { error: delError } = await supabase.from("cards").delete().eq("deck_id", id).not("id", "in", `(${keep})`);
      if (delError) throw delError;
      const { error: updError } = await supabase.from("decks").update(row).eq("id", id).eq("user_id", user.id);
      if (updError) throw updError;
    }
  } catch (e) {
    return { errors: [`Couldn't save: ${(e as { message?: string }).message ?? String(e)}`] };
  }

  revalidatePath("/", "layout");
  redirect(`/deck/${deckId}`);
}

// Quick add from the deck list / study page: saves one card straight away, at the end of the deck.
export async function addCard(deckId: string, input: { prompt: string; answer: string }): Promise<string | null> {
  const prompt = typeof input?.prompt === "string" ? input.prompt.trim() : "";
  const answer = typeof input?.answer === "string" ? input.answer.trim() : "";
  if (!prompt || !answer) return "Fill in both the question and the answer.";
  const user = await requireUser();
  if (!(await ownsDeck(deckId, user.id))) return "That deck doesn't exist anymore.";

  const supabase = db();
  const { data: last } = await supabase
    .from("cards")
    .select("position")
    .eq("deck_id", deckId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase
    .from("cards")
    .insert({ deck_id: deckId, position: (last?.position ?? -1) + 1, prompt, answer });
  if (error) return `Couldn't add the card: ${error.message}`;

  revalidatePath("/", "layout");
  return null;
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
  revalidatePath("/cards");
}
