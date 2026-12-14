import { JAMB, type Track } from "./syllabus";

export type MockSize = "quick" | "full";

// How many questions per subject, and how long, for a mock.
export function mockPlan(track: Track | null, subjectCount: number, size: MockSize, subjects: string[]) {
  if (size === "full" && track === "jamb") {
    const counts = subjects.map((id) => (id === JAMB.compulsory ? JAMB.questions.english : JAMB.questions.other));
    return { counts, minutes: JAMB.minutes };
  }
  if (size === "full") return { counts: subjects.map(() => 50), minutes: 60 * subjectCount }; // WAEC/NECO objective paper
  const counts = subjects.map(() => 10);
  const perQuestion = track === "jamb" ? 40 : 60; // seconds; JAMB is ~40 s a question
  return { counts, minutes: Math.ceil((counts.reduce((a, b) => a + b, 0) * perQuestion) / 60) };
}
