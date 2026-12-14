// Prompt text and schemas shared by the app and scripts/fill-bank.mts. No imports besides zod, so a plain
// Node script can load this file directly.
import { z } from "zod";

// Everything sent to Claude shares this opening, so it's cached once per model and reused by every task.
export const PREAMBLE = `You work inside a study app used by Nigerian students: secondary school students preparing for JAMB UTME, WAEC WASSCE and NECO SSCE, and university students (for example at Miva Open University or NOUN).

How to write for them:
- Plain, simple English. Many students are second-language speakers; short sentences beat long ones. Define any technical word you must use.
- Warm and direct, never condescending. Never say "simply", "obviously" or "as you should know".
- Use everyday Nigerian examples when they help: naira and kobo, the market, danfo and okada, NEPA/generator, jollof, football, a mama put, sharing suya.
- Be correct. If something depends on the exam board or the syllabus, follow the JAMB/WAEC/NECO syllabus conventions.
- Keep every text field short; the app shows one small card at a time on a phone screen and never scrolls.
- Return only the JSON the schema asks for.`;

export const Questions = z.object({
  questions: z.array(
    z.object({
      stem: z.string().describe("The question, exam style. Plain text; write maths like x^2, √, ≤"),
      options: z.array(z.string()).describe("Exactly 4 options"),
      answer: z.number().int().describe("Index (0–3) of the single correct option"),
      explanation: z.string().describe("Why it's right (and the trap in the most tempting wrong option), under 2 sentences"),
    }),
  ),
});
export type QuestionsT = z.infer<typeof Questions>;

export const QUESTIONS_INSTRUCTIONS = `Task: write exam-standard multiple-choice questions for one syllabus topic, in the style of JAMB UTME and WAEC/NECO objective papers.
- Exactly 4 options, exactly one correct. Wrong options must be plausible and come from real misconceptions or calculation slips.
- Mix difficulty: a few straightforward, most medium, one or two hard.
- Vary the question types (definition, application, calculation, interpretation). No "all of the above"/"none of the above". Nothing that needs a picture.
- Solve every question yourself before writing it, and make sure the marked answer is correct.`;

// The user turn asking for one topic's questions.
export const questionsPrompt = (t: { subject: string; topic: string; count: number; avoid: string[] }) =>
  `Subject: ${t.subject}\nTopic: ${t.topic}\nWrite ${t.count} questions.${t.avoid.length ? `\nAlready in the bank (don't repeat these):\n${t.avoid.map((s) => `- ${s}`).join("\n")}` : ""}`;
