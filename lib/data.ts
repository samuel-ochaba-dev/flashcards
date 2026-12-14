import { db } from "./supabase";
import type { Card, Deck } from "./types";

// A deck and its cards, only if it belongs to userId.
export async function getDeck(id: string, userId: string): Promise<{ deck: Deck; cards: Card[] } | null> {
  const supabase = db();
  const { data: deck, error } = await supabase
    .from("decks")
    .select("id, title, description")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error && error.code !== "22P02") throw new Error(error.message); // 22P02 = not a valid uuid → 404
  if (!deck) return null;

  const { data: cards, error: cardsError } = await supabase
    .from("cards")
    .select("*")
    .eq("deck_id", id)
    .order("position");
  if (cardsError) throw new Error(cardsError.message);

  return { deck: deck as Deck, cards: (cards ?? []) as Card[] };
}

// True if the deck exists and belongs to userId.
export async function ownsDeck(id: string, userId: string): Promise<boolean> {
  const { data } = await db().from("decks").select("id").eq("id", id).eq("user_id", userId).maybeSingle();
  return !!data;
}
