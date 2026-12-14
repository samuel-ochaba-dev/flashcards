import { db } from "./supabase";
import { gradeExplanation, type IdeaT, type LessonT, type ProbeT } from "./ai/tasks";
import {
  addStudyCard,
  linkPrereq,
  lessonFor,
  probeFor,
  recordMastery,
  studyDeckFor,
  subjectName,
  upsertConcept,
  type Concept,
} from "./study";

// The tutor loop (the app drives it; each AI call is one small, focused task):
//   check: the student explains the idea in their own words → graded
//   understood → done (a flashcard is made)
//   not yet → the grader names likely missing prerequisites ("gaps")
//     → a one-question probe on each gap
//         right → that's not the problem, next gap
//         wrong → that gap becomes the new idea: teach it → check it (and dig again if needed, up to MAX_DEPTH)
//     → back up: re-teach the original idea → check it again
export const MAX_DEPTH = 3;
const MAX_GAPS = 2; // per idea, so a session never balloons

type Kind = "word" | "idea";
type Suspect = { conceptId: string; name: string; why: string; kind: Kind };
type Frame = {
  conceptId: string;
  name: string;
  statement: string;
  kind: Kind;
  subject: string;
  question: string;
  depth: number;
  attempts: number;
  taught: boolean;
  suspects: Suspect[];
  next: "complete" | "probe" | "lesson" | null; // what Continue does after a result
  modelAnswer: string;
  understood: boolean;
};

export type Outcome = "understood" | "repaired" | "review";
export type TutorState = {
  title: string;
  subject: string | null;
  topic: string | null;
  material: string;
  queue: IdeaT[];
  total: number;
  stack: Frame[];
  phase: "check" | "result" | "probe" | "probe_result" | "lesson" | "done";
  result?: { verdict: "understood" | "partly" | "not_yet"; feedback: string; modelAnswer: string; answer: string; gaps: string[] };
  probe?: ProbeT & { name: string; why: string; chosen?: number };
  lesson?: LessonT & { name: string };
  done: { name: string; outcome: Outcome; depth: number }[];
  cards: number;
};

export type TutorAction =
  | { type: "answer"; text: string }
  | { type: "dontknow" }
  | { type: "choose"; index: number }
  | { type: "continue" }
  | { type: "learned" }
  | { type: "skip" };

export function newState(a: { title: string; subject: string | null; topic: string | null; material: string; ideas: IdeaT[] }): TutorState {
  const ideas = a.ideas.filter((i) => i.name !== "Unreadable").slice(0, 6);
  return { title: a.title, subject: a.subject, topic: a.topic, material: a.material.slice(0, 8000), queue: ideas, total: ideas.length, stack: [], phase: "done", done: [], cards: 0 };
}

// Kick off a new session on its first idea.
export const begin = (s: TutorState) => nextMain(s);

const top = (s: TutorState) => s.stack[s.stack.length - 1];
const subjectOf = (s: TutorState) => s.subject ?? "general";

// Start the next main idea, or finish.
async function nextMain(s: TutorState) {
  s.result = s.probe = s.lesson = undefined;
  const idea = s.queue.shift();
  if (!idea) {
    s.phase = "done";
    return;
  }
  const c = await upsertConcept({ subject: subjectOf(s), name: idea.name, summary: idea.statement });
  s.stack.push(frameFor(c, idea.statement, idea.check, 0, "idea"));
  s.phase = "check";
}

function frameFor(c: Concept, statement: string, question: string, depth: number, kind: Kind): Frame {
  return { conceptId: c.id, name: c.name, statement, kind, subject: c.subject, question, depth, attempts: 0, taught: false, suspects: [], next: null, modelAnswer: statement, understood: false };
}

async function teach(userId: string, s: TutorState, f: Frame) {
  const c: Concept = { id: f.conceptId, key: "", name: f.name, subject: f.subject, summary: f.statement };
  const lesson = await lessonFor(userId, c, f.statement);
  f.taught = true;
  f.question = lesson.check;
  if (!f.statement) f.statement = lesson.summary;
  s.lesson = { ...lesson, name: f.name };
  s.result = s.probe = undefined;
  s.phase = "lesson";
}

async function probeNext(userId: string, s: TutorState, f: Frame) {
  const sus = f.suspects[0];
  const c: Concept = { id: sus.conceptId, key: "", name: sus.name, subject: sus.kind === "word" ? "general" : f.subject, summary: null };
  const p = await probeFor(userId, c, sus.kind);
  s.probe = { ...p, name: sus.name, why: sus.why };
  s.result = s.lesson = undefined;
  s.phase = "probe";
}

// After a frame's gaps are dealt with: re-teach it (once), or finish it.
async function resume(userId: string, s: TutorState) {
  const f = top(s);
  if (!f) return nextMain(s);
  if (f.suspects.length) return probeNext(userId, s, f);
  if (!f.taught) return teach(userId, s, f);
  s.result = s.probe = s.lesson = undefined;
  s.phase = "check";
}

async function complete(userId: string, s: TutorState, outcome: Outcome) {
  const f = s.stack.pop()!;
  s.done.push({ name: f.name, outcome, depth: f.depth });
  // Every idea worked on becomes a flashcard, so spaced repetition keeps it fresh.
  const deckId = await studyDeckFor(userId, s.subject);
  await addStudyCard(deckId, f.question, f.modelAnswer || f.statement, outcome === "review" ? 10 : 24 * 60);
  s.cards++;
  // Back to the idea this gap was holding up (re-teach it with the gap fixed), or on to the next main idea.
  if (s.stack.length) await resume(userId, s);
  else await nextMain(s);
}

export async function step(userId: string, s: TutorState, a: TutorAction): Promise<TutorState> {
  const f = top(s);

  if (!f) return s;

  if (s.phase === "check" && (a.type === "answer" || a.type === "dontknow")) {
    const answer = a.type === "answer" ? a.text.slice(0, 2000) : "";
    const known = [...s.done.map((d) => d.name), ...s.stack.map((x) => x.name)];
    const g = await gradeExplanation(userId, { material: s.material, subject: subjectName(f.subject), idea: { name: f.name, statement: f.statement }, question: f.question, answer, depth: f.depth, known });
    f.attempts++;
    f.modelAnswer = g.model_answer || f.statement;
    f.understood = g.verdict === "understood";
    await recordMastery(userId, f.conceptId, g.verdict);

    if (f.understood) f.next = "complete";
    else if (f.attempts >= 2 || f.depth >= MAX_DEPTH) f.next = f.taught ? "complete" : "lesson";
    else {
      // Turn suspected gaps into concepts on the shared map, linked under this idea.
      const inPlay = new Set(known.map((n) => n.toLowerCase()));
      const fresh = g.gaps.filter((x) => !inPlay.has(x.name.toLowerCase())).slice(0, MAX_GAPS);
      f.suspects = [];
      for (const gap of fresh) {
        const c = await upsertConcept({ subject: f.subject, name: gap.name, kind: gap.kind });
        await linkPrereq(f.conceptId, c.id);
        f.suspects.push({ conceptId: c.id, name: c.name, why: gap.why, kind: gap.kind });
      }
      f.next = f.suspects.length ? "probe" : f.taught ? "complete" : "lesson";
    }
    s.result = { verdict: g.verdict, feedback: g.feedback, modelAnswer: f.modelAnswer, answer, gaps: f.suspects.map((x) => x.name) };
    s.phase = "result";
    return s;
  }

  if (s.phase === "result" && a.type === "continue") {
    if (f.next === "complete") await complete(userId, s, f.understood ? (f.depth > 0 || f.attempts > 1 ? "repaired" : "understood") : "review");
    else if (f.next === "probe") await probeNext(userId, s, f);
    else await teach(userId, s, f);
    return s;
  }

  if (s.phase === "probe" && a.type === "choose" && s.probe) {
    const sus = f.suspects[0];
    const right = a.index === s.probe.answer;
    s.probe.chosen = a.index;
    await recordMastery(userId, sus.conceptId, right ? "probe_right" : "probe_wrong");
    s.phase = "probe_result";
    return s;
  }

  if (s.phase === "probe_result" && a.type === "continue" && s.probe) {
    const sus = f.suspects.shift()!;
    const right = s.probe.chosen === s.probe.answer;
    if (right) {
      await resume(userId, s); // not this gap: next suspect, or re-teach the idea
    } else {
      // Found a real gap: it becomes the idea we work on now, one level deeper.
      const c: Concept = { id: sus.conceptId, key: "", name: sus.name, subject: sus.kind === "word" ? "general" : f.subject, summary: null };
      const child = frameFor(c, "", "", f.depth + 1, sus.kind);
      s.stack.push(child);
      await teach(userId, s, child);
    }
    return s;
  }

  if (s.phase === "lesson" && a.type === "learned") {
    s.lesson = undefined;
    s.phase = "check";
    return s;
  }

  if (a.type === "skip") {
    f.suspects = [];
    await complete(userId, s, "review");
    return s;
  }

  return s;
}

// ── Persistence ─────────────────────────────────────────────────────────────────────────────────
export async function createSession(userId: string, materialId: string | null, s: TutorState): Promise<string> {
  const { data, error } = await db()
    .from("study_sessions")
    .insert({ user_id: userId, material_id: materialId, subject: s.subject, topic: s.topic, title: s.title.slice(0, 120), state: s })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id;
}

export async function loadSession(userId: string, id: string) {
  const { data } = await db().from("study_sessions").select("id, title, state, status, subject, topic, updated_at").eq("id", id).eq("user_id", userId).maybeSingle();
  return data as { id: string; title: string; state: TutorState; status: string; subject: string | null; topic: string | null; updated_at: string } | null;
}

export async function saveSession(userId: string, id: string, s: TutorState) {
  await db()
    .from("study_sessions")
    .update({ state: s, status: s.phase === "done" ? "done" : "active", updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId);
}

export async function activeSession(userId: string) {
  const { data } = await db()
    .from("study_sessions")
    .select("id, title, state")
    .eq("user_id", userId)
    .eq("status", "active")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data as { id: string; title: string; state: TutorState } | null;
}

// What the browser gets: no source text, and a probe's answer only once it's been chosen.
export type TutorView = Omit<TutorState, "material" | "queue"> & { remaining: number };
export function viewOf(s: TutorState): TutorView {
  const { material: _m, queue, ...rest } = s;
  const probe = s.probe && s.phase === "probe" ? { ...s.probe, answer: -1, explain: "" } : s.probe;
  return { ...rest, probe, remaining: queue.length };
}
