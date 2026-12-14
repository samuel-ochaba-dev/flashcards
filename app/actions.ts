"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase";
import { AUTH_COOKIE, authToken } from "@/lib/auth";
import { validateDeck } from "@/lib/format";

export async function login(_prev: string | null, form: FormData): Promise<string | null> {
  const password = process.env.APP_PASSWORD;
  if (!password) return "APP_PASSWORD isn't set on the server.";
  if (form.get("password") !== password) return "Wrong password.";

  (await cookies()).set(AUTH_COOKIE, await authToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365, // stay logged in for a year
  });
  redirect("/");
}

export async function logout() {
  (await cookies()).delete(AUTH_COOKIE);
  redirect("/login");
}

// Create (id = null) or update a deck. Replaces all of the deck's cards with the ones given.
export async function saveDeck(id: string | null, input: unknown): Promise<{ errors: string[] }> {
  const { deck, errors } = validateDeck(input);
  if (!deck) return { errors };

  let deckId = id;
  const supabase = db();
  const row = { title: deck.title, description: deck.description };
  try {
    if (!deckId) {
      const { data, error } = await supabase.from("decks").insert(row).select("id").single();
      if (error) throw error;
      deckId = data.id as string;
    }

    // Insert the new cards first, and only then remove the old ones,
    // so a failed save never leaves a deck with its cards missing.
    const cards = deck.questions.map((q, i) => ({
      deck_id: deckId,
      position: i,
      prompt: q.prompt,
      answer: q.answer,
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
      const { error: updError } = await supabase.from("decks").update(row).eq("id", id);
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

export async function deleteDeck(id: string) {
  const { error } = await db().from("decks").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/");
}
