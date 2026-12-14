// Pre-fill the shared question bank for every syllabus topic with the Message Batches API (half the normal price),
// so students never wait for questions to be written on their first practice or mock.
//
//   node --env-file=.env.local scripts/fill-bank.mts                  # show what it would do and the rough cost
//   node --env-file=.env.local scripts/fill-bank.mts --yes            # submit, wait (usually < 1 hour), save questions
//   node --env-file=.env.local scripts/fill-bank.mts --resume <batch> # collect a batch submitted earlier
//   options: --per-topic 10   --subjects mathematics,physics
//
// Needs ANTHROPIC_API_KEY, SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Safe to re-run: topics that already have
// enough questions are skipped.

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { createClient } from "@supabase/supabase-js";
import { PREAMBLE, Questions, QUESTIONS_INSTRUCTIONS, questionsPrompt } from "../lib/ai/prompts.ts";
import { SUBJECTS } from "../lib/syllabus.ts";

const MODEL = "claude-opus-5-5"; // same model as live question writing: these are shared by every student
const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const perTopic = Number(arg("per-topic") ?? 10);
const only = arg("subjects")?.split(",");
const resume = arg("resume");
const yes = process.argv.includes("--yes");

for (const k of ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", ...(yes || resume ? ["ANTHROPIC_API_KEY"] : [])]) {
  if (!process.env[k]) throw new Error(`${k} is not set (run with --env-file=.env.local)`);
}
const anthropic = new Anthropic();
const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

type Job = { id: string; subject: string; topic: string; subjectName: string; topicName: string; count: number; avoid: string[] };

async function existing(subject: string, topic: string) {
  const { data, error } = await db.from("questions").select("stem").eq("subject", subject).eq("topic", topic).or("model.is.null,model.neq.fake");
  if (error) throw new Error(error.message);
  return (data ?? []).map((q) => q.stem as string);
}

// Every topic short of `perTopic` questions becomes one request. Ids are short and stable: s<subject#>t<topic#>.
async function plan(): Promise<Job[]> {
  const jobs: Job[] = [];
  for (const [si, s] of SUBJECTS.entries()) {
    if (only && !only.includes(s.id)) continue;
    for (const [ti, t] of s.topics.entries()) {
      const have = await existing(s.id, t.id);
      if (have.length >= perTopic) continue;
      jobs.push({ id: `s${si}t${ti}`, subject: s.id, topic: t.id, subjectName: s.name, topicName: t.name, count: Math.min(10, perTopic - have.length), avoid: have.map((x) => x.slice(0, 90)) });
    }
  }
  return jobs;
}

function request(j: Job): Anthropic.Messages.BatchCreateParams.Request {
  return {
    custom_id: j.id,
    params: {
      model: MODEL,
      max_tokens: 12000,
      system: [
        { type: "text", text: PREAMBLE },
        { type: "text", text: QUESTIONS_INSTRUCTIONS, cache_control: { type: "ephemeral" } },
      ],
      messages: [{ role: "user", content: questionsPrompt({ subject: j.subjectName, topic: j.topicName, count: j.count, avoid: j.avoid }) }],
      output_config: { effort: "medium", format: zodOutputFormat(Questions) },
    },
  };
}

async function collect(batchId: string, jobs: Map<string, Job>) {
  for (;;) {
    const b = await anthropic.messages.batches.retrieve(batchId);
    if (b.processing_status === "ended") break;
    console.log(`  ${new Date().toLocaleTimeString()}  processing ${b.request_counts.processing}, done ${b.request_counts.succeeded}`);
    await new Promise((r) => setTimeout(r, 60_000));
  }
  let saved = 0;
  const retry: string[] = [];
  for await (const r of await anthropic.messages.batches.results(batchId)) {
    const j = jobs.get(r.custom_id);
    if (!j) continue;
    if (r.result.type !== "succeeded" || r.result.message.stop_reason !== "end_turn") {
      retry.push(`${j.subject}/${j.topic} (${r.result.type === "succeeded" ? r.result.message.stop_reason : r.result.type})`);
      continue;
    }
    const text = r.result.message.content.find((c) => c.type === "text");
    const parsed = text?.type === "text" ? Questions.safeParse(JSON.parse(text.text)) : null;
    if (!parsed?.success) {
      retry.push(`${j.subject}/${j.topic} (unreadable)`);
      continue;
    }
    const rows = parsed.data.questions
      .filter((q) => q.options.length === 4 && q.answer >= 0 && q.answer <= 3 && q.stem.trim())
      .map((q) => ({ subject: j.subject, topic: j.topic, stem: q.stem, options: q.options, answer: q.answer, explanation: q.explanation, model: MODEL }));
    if (rows.length) {
      const { error } = await db.from("questions").insert(rows);
      if (error) retry.push(`${j.subject}/${j.topic} (${error.message})`);
      else saved += rows.length;
    }
  }
  console.log(`\nSaved ${saved} questions.`);
  if (retry.length) console.log(`Not saved (run the script again to retry these):\n  ${retry.join("\n  ")}`);
}

const jobs = await plan();
const byId = new Map(jobs.map((j) => [j.id, j]));

if (resume) {
  console.log(`Collecting batch ${resume}…`);
  await collect(resume, byId);
} else if (!jobs.length) {
  console.log("Every topic already has enough questions.");
} else {
  const questions = jobs.reduce((n, j) => n + j.count, 0);
  // Rough: ~1k input tokens and ~5k output (thinking included) per topic, at half of $4 / $20 per million.
  const low = (jobs.length * (1000 * 4 + 3000 * 20)) / 1e6 / 2;
  const high = (jobs.length * (1000 * 4 + 8000 * 20)) / 1e6 / 2;
  console.log(`${jobs.length} topics need questions (${questions} questions in all).`);
  console.log(`Rough cost with the Batch API: $${low.toFixed(2)}–$${high.toFixed(2)}.`);
  if (!yes) {
    console.log("\nNothing sent. Add --yes to submit.");
  } else {
    const batch = await anthropic.messages.batches.create({ requests: jobs.map(request) });
    console.log(`Submitted batch ${batch.id}. If this stops, collect it later with: --resume ${batch.id}`);
    await collect(batch.id, byId);
  }
}
