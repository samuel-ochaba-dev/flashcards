import { db } from "./supabase";
import type { Track } from "./syllabus";
import { mockPlan, type MockSize } from "./mock-plan";

export { mockPlan, type MockSize };
import { ensureBank, resolveSubject, type Question, type StudySubject } from "./study";

export type MockResult = {
  total: number;
  correct: number;
  score: number; // JAMB: out of 400 (100 per subject); otherwise a percentage
  outOf: number;
  subjects: { id: string; name: string; correct: number; total: number; score: number }[];
  weakTopics: { subject: string; topic: string; name: string; wrong: number }[];
};

const shuffle = <T,>(xs: T[]) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Draws questions spread across each subject's topics, writing new ones into the shared bank where a topic is thin.
export async function buildMock(userId: string, track: Track | null, subjectIds: string[], size: MockSize) {
  const subjects = (await Promise.all(subjectIds.map((id) => resolveSubject(userId, id)))).filter(Boolean) as StudySubject[];
  if (!subjects.length) throw new Error("Pick at least one subject.");
  const plan = mockPlan(track, subjects.length, size, subjects.map((s) => s.id));

  const picked: string[] = [];
  for (const [i, subject] of subjects.entries()) {
    const need = plan.counts[i];
    const perTopic = 5;
    const topics = shuffle(subject.topics).slice(0, Math.max(1, Math.ceil(need / perTopic)));
    // Fill thin topics in parallel (6 at a time): the first mock on a topic is slow, every later one is instant.
    const banks: Question[][] = [];
    for (let k = 0; k < topics.length; k += 6) {
      banks.push(...(await Promise.all(topics.slice(k, k + 6).map((t) => ensureBank(userId, subject, t, perTopic)))));
    }
    const pool = shuffle(banks.flatMap((b) => shuffle(b).slice(0, perTopic + 2)));
    picked.push(...pool.slice(0, need).map((q) => q.id));
  }

  const { data, error } = await db()
    .from("mocks")
    .insert({ user_id: userId, exam: track ?? "other", subjects: subjects.map((s) => s.id), question_ids: picked, duration_seconds: plan.minutes * 60 })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

export type MockRow = {
  id: string;
  exam: string;
  subjects: string[];
  question_ids: string[];
  answers: Record<string, number>;
  duration_seconds: number;
  started_at: string;
  submitted_at: string | null;
  result: MockResult | null;
};

export async function getMock(userId: string, id: string) {
  const { data } = await db().from("mocks").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!data) return null;
  const mock = data as MockRow;
  const { data: qs } = await db().from("questions").select("id, subject, topic, stem, options, answer, explanation").in("id", mock.question_ids);
  const byId = new Map((qs ?? []).map((q) => [q.id, q as Question]));
  const questions = mock.question_ids.map((qid) => byId.get(qid)).filter(Boolean) as Question[];
  return { mock, questions };
}

export const timeLeft = (m: Pick<MockRow, "started_at" | "duration_seconds">) =>
  Math.max(0, Math.round((new Date(m.started_at).getTime() + m.duration_seconds * 1000 - Date.now()) / 1000));

export async function saveMockAnswer(userId: string, id: string, questionId: string, choice: number) {
  const found = await getMock(userId, id);
  if (!found || found.mock.submitted_at) return;
  if (timeLeft(found.mock) <= 0) return;
  const answers = { ...found.mock.answers, [questionId]: choice };
  await db().from("mocks").update({ answers }).eq("id", id).eq("user_id", userId);
}

export async function submitMock(userId: string, id: string): Promise<MockResult | null> {
  const found = await getMock(userId, id);
  if (!found) return null;
  if (found.mock.result) return found.mock.result;
  const { mock, questions } = found;
  const jamb = mock.exam === "jamb";

  const subjects = await Promise.all(mock.subjects.map((sid) => resolveSubject(userId, sid)));
  const perSubject = mock.subjects.map((sid, i) => ({ id: sid, name: subjects[i]?.name ?? sid, correct: 0, total: 0, score: 0 }));
  const wrongByTopic = new Map<string, { subject: string; topic: string; name: string; wrong: number }>();
  const attempts = [];

  for (const q of questions) {
    const chosen = mock.answers[q.id];
    const correct = chosen === q.answer;
    const s = perSubject.find((x) => x.id === q.subject);
    if (s) {
      s.total++;
      if (correct) s.correct++;
    }
    if (!correct) {
      const key = `${q.subject}/${q.topic}`;
      const subject = subjects.find((x) => x?.id === q.subject);
      const name = subject?.topics.find((t) => t.id === q.topic)?.name ?? q.topic;
      const w = wrongByTopic.get(key) ?? { subject: q.subject, topic: q.topic, name, wrong: 0 };
      w.wrong++;
      wrongByTopic.set(key, w);
    }
    if (chosen !== undefined) attempts.push({ user_id: userId, question_id: q.id, chosen, correct, mock_id: id });
  }
  for (const s of perSubject) s.score = s.total ? Math.round((s.correct / s.total) * 100) : 0;

  const correct = perSubject.reduce((a, s) => a + s.correct, 0);
  const total = perSubject.reduce((a, s) => a + s.total, 0);
  const result: MockResult = {
    total,
    correct,
    score: jamb ? perSubject.reduce((a, s) => a + s.score, 0) : total ? Math.round((correct / total) * 100) : 0,
    outOf: jamb ? perSubject.length * 100 : 100,
    subjects: perSubject,
    weakTopics: [...wrongByTopic.values()].sort((a, b) => b.wrong - a.wrong).slice(0, 6),
  };
  if (attempts.length) await db().from("attempts").insert(attempts);
  await db().from("mocks").update({ submitted_at: new Date().toISOString(), result }).eq("id", id).eq("user_id", userId);
  return result;
}
