"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase";
import { requireUser } from "@/lib/session";
import { AiError, MODELS, type Upload } from "@/lib/ai/client";
import { planTopic, readMaterial, markTheory, readOutline, type MarkT, type TopicPlanT } from "@/lib/ai/tasks";
import { JAMB, SUBJECTS, slug, trackById, type Track } from "@/lib/syllabus";
import {
  bankFor,
  cached,
  ensureBank,
  getMaterial,
  getProfile,
  mySubjects,
  recordAttempt,
  resolveSubject,
  saveMaterial,
  upsertConcept,
} from "@/lib/study";
import { begin, createSession, loadSession, newState, saveSession, step, viewOf, type TutorAction, type TutorView } from "@/lib/tutor";
import { buildMock, saveMockAnswer, submitMock, type MockSize } from "@/lib/mock";

type Fail = { error: string };
const fail = (e: unknown): Fail => {
  if (e instanceof AiError) return { error: e.message };
  console.error(e);
  return { error: "Something went wrong. Try again." };
};

// ── Onboarding ──────────────────────────────────────────────────────────────────────────────────
export async function saveProfile(input: { track: Track; subjects: string[]; examDate: string | null; target: number | null; adult: boolean; guardianOk: boolean }) {
  const user = await requireUser();
  if (!trackById(input.track)) return { error: "Pick what you're studying for." };
  const valid = input.subjects.filter((id) => SUBJECTS.some((s) => s.id === id && s.tracks.includes(input.track)));
  if (input.track === "jamb" && (!valid.includes(JAMB.compulsory) || valid.length !== JAMB.picks + 1)) {
    return { error: "JAMB is Use of English plus 3 subjects." };
  }
  if (input.track !== "uni" && valid.length === 0) return { error: "Pick at least one subject." };
  if (!input.adult && !input.guardianOk) return { error: "Under 18? A parent or guardian needs to agree first." };
  const { error } = await db()
    .from("users")
    .update({
      track: input.track,
      subjects: valid,
      exam_date: input.examDate || null,
      target_score: input.target,
      is_adult: input.adult,
      guardian_ok: input.adult || input.guardianOk,
    })
    .eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

// ── Bring something to study → a tutor session ──────────────────────────────────────────────────
export async function bringMaterial(input: {
  kind: "photo" | "pdf" | "text" | "wrong";
  upload: Upload;
  subject?: string | null;
  topic?: string | null;
  wrong?: { chosen?: string; correct?: string };
}): Promise<{ sessionId: string } | Fail> {
  const user = await requireUser();
  if (!input.upload.images?.length && !input.upload.pdf && !input.upload.text?.trim()) return { error: "Add a photo, a PDF or some text first." };
  if ((input.upload.images?.length ?? 0) > 6) return { error: "Up to 6 photos at a time." };
  try {
    const profile = await getProfile(user.id);
    const subjects = await mySubjects(profile);
    const fixed = input.subject ? subjects.find((s) => s.id === input.subject) : null;
    const m = await readMaterial(user.id, input.upload, { subjects: fixed ? [fixed] : subjects, wrong: input.kind === "wrong" ? (input.wrong ?? {}) : undefined });
    if (!m.ideas.length || m.ideas[0].name === "Unreadable") return { error: m.ideas[0]?.statement || "Couldn't find anything to study in that. Try a clearer photo." };

    const subject = fixed?.id ?? (subjects.some((s) => s.id === m.subject) ? m.subject : null);
    const topicList = subjects.find((s) => s.id === subject)?.topics ?? [];
    const topic = input.topic ?? (topicList.some((t) => t.id === m.topic) ? m.topic : null);
    const materialId = await saveMaterial({ userId: user.id, kind: input.kind, subject, topic, title: m.title, body: m.text });
    const state = newState({ title: m.title, subject, topic, material: m.text + (m.note ? `\n\nNote: ${m.note}` : ""), ideas: m.ideas });
    await begin(state);
    return { sessionId: await createSession(user.id, materialId, state) };
  } catch (e) {
    return fail(e);
  }
}

// "Teach me this topic" (no material of your own): the topic is broken into ideas once and shared by everyone.
export async function studyTopic(subjectId: string, topicId: string): Promise<{ sessionId: string } | Fail> {
  const user = await requireUser();
  try {
    const profile = await getProfile(user.id);
    const subject = await resolveSubject(user.id, subjectId);
    const topic = subject?.topics.find((t) => t.id === topicId);
    if (!subject || !topic) return { error: "That topic wasn't found." };

    const exam = subject.course ? "University course" : (trackById(profile.track)?.name ?? "Secondary school");
    const holder = await upsertConcept({ subject: subject.course ? "course" : subject.id, name: `topic ${subject.course ? subject.name + " " : ""}${topic.name}` });
    const plan = await cached<TopicPlanT>(holder.id, "topic_plan", MODELS.content, () => planTopic(user.id, { subject: subject.name, topic: topic.name, exam }));
    const materialId = await saveMaterial({ userId: user.id, kind: "topic", subject: subject.id, topic: topic.id, title: topic.name, body: plan.overview });
    const state = newState({ title: topic.name, subject: subject.id, topic: topic.id, material: plan.overview, ideas: plan.ideas });
    await begin(state);
    return { sessionId: await createSession(user.id, materialId, state) };
  } catch (e) {
    return fail(e);
  }
}

// One move in a tutor session.
export async function tutorStep(sessionId: string, action: TutorAction): Promise<{ state: TutorView } | Fail> {
  const user = await requireUser();
  const session = await loadSession(user.id, sessionId);
  if (!session) return { error: "This session wasn't found." };
  try {
    // step() edits the state it's given: work on a copy so a failure leaves the saved session as it was.
    const state = await step(user.id, structuredClone(session.state), action);
    await saveSession(user.id, sessionId, state);
    return { state: viewOf(state) };
  } catch (e) {
    return fail(e);
  }
}

// ── Practice ────────────────────────────────────────────────────────────────────────────────────
export type PracticeQuestion = { id: string; stem: string; options: string[] };

export async function startPractice(subjectId: string, topicId: string): Promise<{ questions: PracticeQuestion[] } | Fail> {
  const user = await requireUser();
  try {
    const subject = await resolveSubject(user.id, subjectId);
    const topic = subject?.topics.find((t) => t.id === topicId);
    if (!subject || !topic) return { error: "That topic wasn't found." };
    const bank = await ensureBank(user.id, subject, topic, 8);
    const sample = [...bank].sort(() => Math.random() - 0.5).slice(0, 8);
    return { questions: sample.map((q) => ({ id: q.id, stem: q.stem, options: q.options })) };
  } catch (e) {
    return fail(e);
  }
}

export async function answerPractice(questionId: string, chosen: number) {
  const user = await requireUser();
  const { data: q } = await db().from("questions").select("answer, explanation").eq("id", questionId).single();
  if (!q) return { error: "Question not found." };
  const correct = q.answer === chosen;
  await recordAttempt(user.id, questionId, chosen, correct);
  return { correct, answer: q.answer as number, explanation: q.explanation as string };
}

// "I don't get this": study the idea behind a practice question you got wrong.
export async function studyQuestion(questionId: string, chosen: number): Promise<{ sessionId: string } | Fail> {
  const { data: q } = await db().from("questions").select("subject, topic, stem, options, answer").eq("id", questionId).single();
  if (!q) return { error: "Question not found." };
  const options = q.options as string[];
  return bringMaterial({
    kind: "wrong",
    subject: q.subject,
    topic: q.topic,
    upload: { text: `${q.stem}\n${options.map((o, i) => `${"ABCD"[i]}. ${o}`).join("\n")}` },
    wrong: { chosen: options[chosen], correct: options[q.answer] },
  });
}

// ── Mock exams ──────────────────────────────────────────────────────────────────────────────────
export async function startMock(subjects: string[], size: MockSize): Promise<{ id: string } | Fail> {
  const user = await requireUser();
  try {
    const profile = await getProfile(user.id);
    return { id: await buildMock(user.id, profile.track, subjects, size) };
  } catch (e) {
    return fail(e);
  }
}

export async function answerMock(mockId: string, questionId: string, choice: number) {
  const user = await requireUser();
  await saveMockAnswer(user.id, mockId, questionId, choice);
}

export async function finishMock(mockId: string) {
  const user = await requireUser();
  await submitMock(user.id, mockId);
  revalidatePath(`/mock/${mockId}`);
}

// ── Mark a written answer (WAEC/NECO theory, university) ────────────────────────────────────────
export async function markAnswer(input: { upload: Upload; subject: string }): Promise<{ id: string } | Fail> {
  const user = await requireUser();
  if (!input.upload.images?.length && !input.upload.pdf && !input.upload.text?.trim()) return { error: "Add a photo of the question and your answer first." };
  try {
    const subject = await resolveSubject(user.id, input.subject);
    const result = await markTheory(user.id, input.upload, subject?.name ?? "General");
    const id = await saveMaterial({ userId: user.id, kind: "theory", subject: subject?.id ?? null, topic: null, title: result.question.slice(0, 100), body: result.question, result });
    return { id };
  } catch (e) {
    return fail(e);
  }
}

// "Study what I missed" after a marked answer: the tutor works through the missing points.
export async function studyMark(materialId: string): Promise<{ sessionId: string } | Fail> {
  const user = await requireUser();
  const m = await getMaterial(user.id, materialId);
  if (!m || m.kind !== "theory" || !m.result) return { error: "That marked answer wasn't found." };
  const r = m.result as MarkT;
  const text = [`Question: ${r.question}`, `Points an examiner wanted: ${r.missing.join("; ")}`, `Model answer: ${r.better_answer}`].join("\n\n");
  return bringMaterial({ kind: "text", subject: m.subject, upload: { text } });
}

// ── University courses ──────────────────────────────────────────────────────────────────────────
export async function addCourse(input: { title: string; upload: Upload }): Promise<{ id: string } | Fail> {
  const user = await requireUser();
  if (!input.title.trim() && !input.upload.images?.length && !input.upload.pdf && !input.upload.text?.trim()) {
    return { error: "Give the course a name, or add its outline." };
  }
  try {
    const outline = await readOutline(user.id, input.upload, input.title.trim());
    const seen = new Set<string>();
    const topics = outline.topics
      .map((t) => ({ id: slug(t.name).slice(0, 60), name: t.name.slice(0, 80) }))
      .filter((t) => t.id && !seen.has(t.id) && seen.add(t.id))
      .slice(0, 24);
    const { data, error } = await db()
      .from("courses")
      .insert({ user_id: user.id, title: (input.title.trim() || outline.title).slice(0, 80), topics })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    revalidatePath("/learn");
    return { id: `course-${data.id}` };
  } catch (e) {
    return fail(e);
  }
}

export async function removeCourse(id: string) {
  const user = await requireUser();
  await db().from("courses").delete().eq("id", id.replace(/^course-/, "")).eq("user_id", user.id);
  revalidatePath("/learn");
  redirect("/learn");
}

export async function bankSize(subjectId: string, topicId: string) {
  return (await bankFor(subjectId, topicId)).length;
}
