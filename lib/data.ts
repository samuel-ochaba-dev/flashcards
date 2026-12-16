import { db } from "./supabase";
import type { Card, Deck } from "./types";

// A deck and its cards, only if it belongs to userId. One round trip: the cards come embedded in the deck row.
export async function getDeck(id: string, userId: string): Promise<{ deck: Deck; cards: Card[] } | null> {
  const { data, error } = await db()
    .from("decks")
    .select("id, title, description, cards(*)")
    .eq("id", id)
    .eq("user_id", userId)
    .order("position", { referencedTable: "cards" })
    .maybeSingle();
  if (error && error.code !== "22P02") throw new Error(error.message); // 22P02 = not a valid uuid → 404
  if (!data) return null;

  const { cards, ...deck } = data as Deck & { cards: Card[] | null };
  return { deck, cards: cards ?? [] };
}

// True if the deck exists and belongs to userId.
export async function ownsDeck(id: string, userId: string): Promise<boolean> {
  const { data } = await db().from("decks").select("id").eq("id", id).eq("user_id", userId).maybeSingle();
  return !!data;
}
