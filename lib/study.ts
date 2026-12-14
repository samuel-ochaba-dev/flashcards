import { db } from "./supabase";
import { SUBJECTS, subjectById, slug, type Track } from "./syllabus";
import { makeLesson, makeProbe, makeQuestions, type LessonT, type ProbeT } from "./ai/tasks";
import { AiError, FAKE_AI, MODELS } from "./ai/client";

// Test runs (AI_FAKE=1) tag what they write as "fake"; real runs never read those rows.
const TAG = (model: string) => (FAKE_AI ? "fake" : model);
const REAL_ONLY = "model.is.null,model.neq.fake";

// ── Profile ─────────────────────────────────────────────────────────────────────────────────────
export type Profile = {
  id: string;
  nickname: string;
  track: Track | null;
  subjects: string[];
  exam_date: string | null;
  target_score: number | null;
  is_adult: boolean | null;
  guardian_ok: boolean;
};

export async function getProfile(userId: string): Promise<Profile> {
  const { data, error } = await db()
    .from("users")
    .select("id, nickname, track, subjects, exam_date, target_score, is_adult, guardian_ok")
    .eq("id", userId)
    .single();
  if (error) throw new Error(error.message);
  return data as Profile;
}

// ── Subjects: syllabus subjects, plus a university student's own courses ─────────────────────────
export type StudySubject = { id: string; name: string; topics: { id: string; name: string }[]; course?: boolean };

export async function getCourses(userId: string): Promise<StudySubject[]> {
  const { data } = await db().from("courses").select("id, title, topics").eq("user_id", userId).order("created_at");
  return (data ?? []).map((c) => ({ id: `course-${c.id}`, name: c.title, topics: c.topics as StudySubject["topics"], course: true }));
}

export async function mySubjects(profile: Profile): Promise<StudySubject[]> {
  const syllabus = profile.subjects.map(subjectById).filter((s) => !!s) as StudySubject[];
  return [...syllabus, ...(await getCourses(profile.id))];
}

export async function resolveSubject(userId: string, id: string): Promise<StudySubject | null> {
  if (id.startsWith("course-")) {
    const { data } = await db().from("courses").select("id, title, topics").eq("id", id.slice(7)).eq("user_id", userId).maybeSingle();
    return data ? { id, name: data.title, topics: data.topics as StudySubject["topics"], course: true } : null;
  }
  return subjectById(id) ?? null;
}

export const allSyllabusSubjects = () => SUBJECTS;

// ── The shared concept map ──────────────────────────────────────────────────────────────────────
export type Concept = { id: string; key: string; name: string; subject: string; summary: string | null };

// Plain words ("series", "accomplish") are shared across subjects; ideas belong to a subject.
export const conceptKey = (subject: string, name: string, kind: "word" | "idea" = "idea") =>
  kind === "word" ? `word:${slug(name)}` : `${subject.startsWith("course-") ? "course" : subject}:${slug(name)}`;

export async function upsertConcept(c: { subject: string; name: string; kind?: "word" | "idea"; summary?: string }): Promise<Concept> {
  const key = conceptKey(c.subject, c.name, c.kind);
  const supabase = db();
  const found = await supabase.from("concepts").select("id, key, name, subject, summary").eq("key", key).maybeSingle();
  if (found.data) return found.data as Concept;
  const subject = c.kind === "word" ? "general" : c.subject.startsWith("course-") ? "course" : c.subject;
  const { data, error } = await supabase
    .from("concepts")
    .insert({ key, name: c.name, subject, summary: c.summary ?? null })
    .select("id, key, name, subject, summary")
    .single();
  if (error?.code === "23505") {
    const again = await supabase.from("concepts").select("id, key, name, subject, summary").eq("key", key).single();
    return again.data as Concept;
  }
  if (error) throw new Error(error.message);
  return data as Concept;
}

export async function linkPrereq(conceptId: string, prereqId: string) {
  if (conceptId === prereqId) return;
  await db().from("concept_edges").upsert({ concept_id: conceptId, prereq_id: prereqId }, { ignoreDuplicates: true });
}

// AI content shared by every student, made once per concept: the first student pays, the rest read it free.
export async function cached<T>(conceptId: string, kind: string, model: string, make: () => Promise<T>): Promise<T> {
  const supabase = db();
  let q = supabase.from("concept_content").select("data").eq("concept_id", conceptId).eq("kind", kind);
  if (!FAKE_AI) q = q.or(REAL_ONLY);
  const hit = await q.maybeSingle();
  if (hit.data) return hit.data.data as T;
  const made = await make();
  await supabase.from("concept_content").upsert({ concept_id: conceptId, kind, data: made, model: TAG(model) }, { ignoreDuplicates: true });
  return made;
}

export function lessonFor(userId: string, c: Concept, statement?: string): Promise<LessonT> {
  return cached(c.id, "lesson", MODELS.content, () => makeLesson(userId, { name: c.name, subject: subjectName(c.subject), statement }));
}

export function probeFor(userId: string, c: Concept, kind: "word" | "idea"): Promise<ProbeT> {
  return cached(c.id, "probe", MODELS.quick, async () => {
    const p = await makeProbe(userId, { name: c.name, subject: subjectName(c.subject), kind });
    if (p.options.length !== 4 || p.answer < 0 || p.answer > 3) throw new AiError("The quick check came out wrong. Try again.");
    return p;
  });
}

export const subjectName = (id: string) =>
  id === "general" ? "Everyday English" : id === "course" ? "University course" : (subjectById(id)?.name ?? id);

// ── What the student understands ────────────────────────────────────────────────────────────────
// Moves the 0..1 score: "set" for a firm result, otherwise nudges toward it.
export async function recordMastery(userId: string, conceptId: string, result: "understood" | "partly" | "not_yet" | "probe_right" | "probe_wrong") {
  const supabase = db();
  const { data } = await supabase.from("mastery").select("score, seen").eq("user_id", userId).eq("concept_id", conceptId).maybeSingle();
  const old = data?.score ?? 0;
  const score =
    result === "understood" ? Math.min(1, Math.max(old, 0.6) + 0.2)
    : result === "probe_right" ? Math.min(1, Math.max(old, 0.5) + 0.1)
    : result === "partly" ? Math.min(old, 0.5) + 0.1
    : Math.min(old, 0.2);
  await supabase
    .from("mastery")
    .upsert({ user_id: userId, concept_id: conceptId, score, seen: (data?.seen ?? 0) + 1, updated_at: new Date().toISOString() });
}

// ── Materials and study sessions ────────────────────────────────────────────────────────────────
export async function saveMaterial(m: {
  userId: string;
  kind: string;
  subject: string | null;
  topic: string | null;
  title: string;
  body: string;
  result?: unknown;
}): Promise<string> {
  const { data, error } = await db()
    .from("materials")
    .insert({ user_id: m.userId, kind: m.kind, subject: m.subject, topic: m.topic, title: m.title.slice(0, 120), body: m.body, result: m.result ?? null })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id;
}

export async function getMaterial(userId: string, id: string) {
  const { data } = await db().from("materials").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  return data as { id: string; kind: string; subject: string | null; topic: string | null; title: string; body: string; result: unknown; created_at: string } | null;
}

// ── Flashcards made while studying ──────────────────────────────────────────────────────────────
export async function studyDeckFor(userId: string, subjectId: string | null): Promise<string> {
  const supabase = db();
  const key = subjectId ?? "general";
  const found = await supabase.from("decks").select("id").eq("user_id", userId).eq("auto", true).eq("subject", key).maybeSingle();
  if (found.data) return found.data.id;
  const subject = subjectId ? await resolveSubject(userId, subjectId) : null;
  const { data, error } = await supabase
    .from("decks")
    .insert({ user_id: userId, title: `${subject?.name ?? "My study"} · from studying`, description: "Cards the tutor made from what you studied", subject: key, auto: true })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id;
}

export async function addStudyCard(deckId: string, prompt: string, answer: string, dueInMinutes: number) {
  const supabase = db();
  const { count } = await supabase.from("cards").select("id", { count: "exact", head: true }).eq("deck_id", deckId);
  await supabase.from("cards").insert({
    deck_id: deckId,
    position: count ?? 0,
    prompt: prompt.slice(0, 500),
    answer: answer.slice(0, 800),
    due_at: new Date(Date.now() + dueInMinutes * 60_000).toISOString(),
    interval_minutes: 0,
  });
}

// ── Practice questions (shared bank) ────────────────────────────────────────────────────────────
export type Question = { id: string; subject: string; topic: string; stem: string; options: string[]; answer: number; explanation: string };

export async function bankFor(subject: string, topic: string): Promise<Question[]> {
  let q = db().from("questions").select("id, subject, topic, stem, options, answer, explanation").eq("subject", subject).eq("topic", topic);
  if (!FAKE_AI) q = q.or(REAL_ONLY);
  const { data } = await q;
  return (data ?? []) as Question[];
}

// Make sure a topic has at least `min` questions; writes new ones with the content model (shared by everyone).
export async function ensureBank(userId: string | null, subject: { id: string; name: string }, topic: { id: string; name: string }, min: number) {
  const have = await bankFor(subject.id, topic.id);
  if (have.length >= min) return have;
  const made = await makeQuestions(userId, {
    subject: subject.name,
    topic: topic.name,
    count: Math.min(10, Math.max(min - have.length, 6)),
    avoid: have.map((q) => q.stem.slice(0, 90)),
  });
  const rows = made.questions
    .filter((q) => q.options.length === 4 && q.answer >= 0 && q.answer <= 3 && q.stem.trim())
    .map((q) => ({ subject: subject.id, topic: topic.id, stem: q.stem, options: q.options, answer: q.answer, explanation: q.explanation, model: TAG(MODELS.content) }));
  if (rows.length) await db().from("questions").insert(rows);
  return bankFor(subject.id, topic.id);
}

export async function recordAttempt(userId: string, questionId: string, chosen: number, correct: boolean, mockId?: string) {
  await db().from("attempts").insert({ user_id: userId, question_id: questionId, chosen, correct, mock_id: mockId ?? null });
}

// ── Progress per topic ──────────────────────────────────────────────────────────────────────────
export type TopicStat = { attempts: number; correct: number; studied: number };

export async function topicStats(userId: string, subject: string): Promise<Record<string, TopicStat>> {
  const supabase = db();
  const [att, ses] = await Promise.all([
    supabase.from("attempts").select("correct, questions!inner(subject, topic)").eq("user_id", userId).eq("questions.subject", subject).order("created_at", { ascending: false }).limit(3000),
    supabase.from("study_sessions").select("topic").eq("user_id", userId).eq("subject", subject),
  ]);
  const stats: Record<string, TopicStat> = {};
  const get = (t: string) => (stats[t] ??= { attempts: 0, correct: 0, studied: 0 });
  for (const a of (att.data ?? []) as unknown as { correct: boolean; questions: { topic: string } | { topic: string }[] }[]) {
    const q = Array.isArray(a.questions) ? a.questions[0] : a.questions;
    const s = get(q.topic);
    s.attempts++;
    if (a.correct) s.correct++;
  }
  for (const s of ses.data ?? []) if (s.topic) get(s.topic).studied++;
  return stats;
}

// new → studying → practising → strong
export type TopicStatus = "new" | "studying" | "weak" | "strong";
export function topicStatus(s: TopicStat | undefined): TopicStatus {
  if (!s || (s.attempts === 0 && s.studied === 0)) return "new";
  if (s.attempts < 5) return "studying";
  return s.correct / s.attempts >= 0.7 ? "strong" : "weak";
}
