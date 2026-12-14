// One flashcard, in the same shape as the JSON import format.
export type Question = {
  prompt: string; // front
  answer: string; // back
};

export type DeckInput = {
  title: string;
  description: string | null;
  questions: Question[];
};

export type Deck = { id: string; title: string; description: string | null };

export type Card = Question & {
  id: string;
  deck_id: string;
  position: number;
  due_at?: string | null; // next reminder
  interval_minutes?: number; // spaced-repetition interval
};
