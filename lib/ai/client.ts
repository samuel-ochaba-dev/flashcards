import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { db } from "@/lib/supabase";
import { PREAMBLE } from "./prompts";

// Which model does what (cost per million tokens, input/output):
// - content ($4/$20): Claude Opus 5.5. Shared material written ONCE and reused by every student
//   (lessons, practice questions, topic breakdowns), so the best quality is worth it.
// - judge ($2/$10): Claude Sonnet 5.5. Per-student judgment that has to be right in the moment:
//   reading photos and PDFs, grading explanations, finding the gap, marking written answers.
// - quick ($0.10/$0.50): Claude Haiku 5.5. High-volume simple jobs: one-question checks.
export const MODELS = {
  content: "claude-opus-5-5",
  judge: "claude-sonnet-5-5",
  quick: "claude-haiku-5-5",
} as const;
type ModelId = (typeof MODELS)[keyof typeof MODELS];

// [input, output, cache read, cache write (5-min)] in $ per million tokens
const PRICE: Record<ModelId, [number, number, number, number]> = {
  "claude-opus-5-5": [4, 20, 0.2, 5],
  "claude-sonnet-5-5": [2, 10, 0.1, 2.5],
  "claude-haiku-5-5": [0.1, 0.5, 0.01, 0.125],
};

// Calls per student per day (protects the bill if an account is abused).
const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT ?? 150);
// AI_FAKE=1: canned answers, no API calls (for building and testing the screens).
export const FAKE_AI = process.env.AI_FAKE === "1";

export class AiError extends Error {}

let client: Anthropic | null = null;
const anthropic = () => {
  if (!client) {
    if (!process.env.ANTHROPIC_API_KEY) throw new AiError("The AI isn't set up yet (ANTHROPIC_API_KEY is missing).");
    client = new Anthropic(); // reads ANTHROPIC_API_KEY; retries 429/5xx twice by itself
  }
  return client;
};


export type Content = Anthropic.Beta.BetaContentBlockParam[];

export async function runTask<S extends z.ZodType>(opts: {
  task: string; // name, for the usage log
  model: ModelId;
  effort: "low" | "medium" | "high";
  instructions: string; // the task's fixed system prompt (cached)
  content: Content; // the user turn
  schema: S;
  maxTokens?: number;
  userId: string | null;
  fake: () => z.infer<S>;
}): Promise<z.infer<S>> {
  if (FAKE_AI) {
    await new Promise((r) => setTimeout(r, 300));
    return opts.fake();
  }
  if (opts.userId) await checkDailyLimit(opts.userId);

  // Opus/Sonnet: if a safety check wrongly declines a harmless study request, the API retries on a fallback model itself.
  const fallback: Pick<Anthropic.Beta.MessageCreateParamsNonStreaming, "betas" | "fallbacks"> =
    opts.model === MODELS.quick ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" };
  let response;
  try {
    response = await anthropic().beta.messages.parse({
      model: opts.model,
      max_tokens: opts.maxTokens ?? 8000,
      // Stable prefix first: the preamble + task instructions are identical on every call of this task, so they're
      // read from the prompt cache (~5–10% of the normal input price) after the first call.
      system: [
        { type: "text", text: PREAMBLE },
        { type: "text", text: opts.instructions, cache_control: { type: "ephemeral" } },
      ],
      messages: [{ role: "user", content: opts.content }],
      output_config: { effort: opts.effort, format: betaZodOutputFormat(opts.schema) },
      ...fallback,
    });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) throw new AiError("The tutor is busy right now. Try again in a minute.");
    if (e instanceof Anthropic.AuthenticationError) throw new AiError("The AI key isn't valid. Check ANTHROPIC_API_KEY.");
    if (e instanceof Anthropic.BadRequestError) throw new AiError("That couldn't be read. Try a clearer photo or shorter text.");
    if (e instanceof Anthropic.APIError) throw new AiError("The tutor couldn't answer just now. Try again.");
    throw e;
  }

  logUsage(opts.task, opts.model, opts.userId, response.usage).catch(() => {});

  if (response.stop_reason === "refusal") throw new AiError("The tutor can't help with that one.");
  if (response.stop_reason === "max_tokens") throw new AiError("That was too long to handle in one go. Try a smaller piece.");
  if (!response.parsed_output) throw new AiError("The tutor's answer came back garbled. Try again.");
  return response.parsed_output as z.infer<S>;
}

async function checkDailyLimit(userId: string) {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const { count } = await db()
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since.toISOString());
  if ((count ?? 0) >= DAILY_LIMIT) throw new AiError("You've reached today's limit for the tutor. It resets at 1am.");
}

async function logUsage(task: string, model: ModelId, userId: string | null, usage: Anthropic.Beta.BetaUsage) {
  const [inP, outP, readP, writeP] = PRICE[model];
  const input = usage.input_tokens ?? 0;
  const output = usage.output_tokens ?? 0;
  const read = usage.cache_read_input_tokens ?? 0;
  const write = usage.cache_creation_input_tokens ?? 0;
  const cost = (input * inP + output * outP + read * readP + write * writeP) / 1e6;
  await db().from("ai_usage").insert({
    user_id: userId,
    task,
    model,
    input_tokens: input,
    output_tokens: output,
    cache_read_tokens: read,
    cache_write_tokens: write,
    cost_usd: cost,
  });
}

// What a student sent: photos (already resized in the browser), a PDF, and/or text.
export type Upload = { images?: { data: string; type: "image/jpeg" | "image/png" | "image/webp" }[]; pdf?: string; text?: string };

export function uploadContent(u: Upload, note: string): Content {
  const blocks: Content = [];
  for (const img of u.images ?? []) blocks.push({ type: "image", source: { type: "base64", media_type: img.type, data: img.data } });
  if (u.pdf) blocks.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: u.pdf } });
  if (u.text?.trim()) blocks.push({ type: "text", text: `<student_text>\n${u.text.trim()}\n</student_text>` });
  blocks.push({ type: "text", text: note });
  return blocks;
}
