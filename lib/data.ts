import { db } from "./supabase";
import type { Card, Deck } from "./types";

export async function getDeck(id: string): Promise<{ deck: Deck; cards: Card[] } | null> {
  const supabase = db();
  const { data: deck, error } = await supabase
    .from("decks")
    .select("id, title, description")
    .eq("id", id)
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
