import type { DeckInput, Question } from "./types";

// Validation + JSON import/export. Used by the browser (instant errors) and the server (final check).

type Result = { deck?: DeckInput; errors: string[] };

const text = (v: unknown) =>
  typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
const optional = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export function parseDeckJson(raw: string): Result {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    return { errors: [`That isn't valid JSON: ${(e as Error).message}`] };
  }
  // A bare array of questions is fine too.
  if (Array.isArray(data)) data = { title: "Untitled deck", questions: data };
  return validateDeck(data);
}

// Older multiple-choice JSON still works: the correct option's text becomes the answer.
function answerFromOptions(q: Record<string, unknown>): string | null {
  if (!Array.isArray(q.options)) return null;
  const correct = text(q.correct_option_id);
  const match = q.options.find(
    (o) => o && typeof o === "object" && text((o as Record<string, unknown>).id) === correct,
  ) as Record<string, unknown> | undefined;
  return match ? text(match.text) : null;
}

export function validateDeck(data: unknown): Result {
  if (!data || typeof data !== "object") {
    return { errors: ["Expected an object with a title and questions, or an array of questions."] };
  }
  const d = data as Record<string, unknown>;
  const errors: string[] = [];

  const title = text(d.title);
  if (!title) errors.push('The deck needs a "title".');
  if (d.description != null && typeof d.description !== "string") {
    errors.push('"description" must be text.');
  }
  if (!Array.isArray(d.questions)) {
    errors.push('Missing a "questions" array.');
    return { errors };
  }
  if (d.questions.length === 0) errors.push("Add at least one card.");

  const questions: Question[] = d.questions.map((raw, i) => {
    const n = `Card ${i + 1}`;
    const q = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

    const prompt = text(q.prompt);
    if (!prompt) errors.push(`${n}: the question ("prompt") is missing.`);

    let answer = text(q.answer);
    if (!answer && q.options !== undefined) {
      answer = answerFromOptions(q) ?? "";
      if (!answer) errors.push(`${n}: correct_option_id doesn't match any option, so there's no answer.`);
    } else if (!answer) {
      errors.push(`${n}: the answer ("answer") is missing.`);
    }

    return { prompt, answer };
  });

  if (errors.length) return { errors };
  return { errors, deck: { title, description: optional(d.description), questions } };
}

// Deck → JSON in the import format.
export function toExportJson(deck: DeckInput): string {
  return JSON.stringify(
    {
      title: deck.title,
      ...(deck.description ? { description: deck.description } : {}),
      questions: deck.questions.map((q) => ({
        prompt: q.prompt,
        answer: q.answer,
      })),
    },
    null,
    2,
  );
}

export const EXAMPLE_JSON = toExportJson({
  title: "Levels of Abstraction in Computing",
  description: "The five levels of a computer system and the fields that cover them",
  questions: [
    {
      prompt: "Which field covers all five levels?",
      answer: "Information Technology",
    },
  ],
});
