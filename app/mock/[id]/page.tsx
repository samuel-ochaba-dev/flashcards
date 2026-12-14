import { notFound } from "next/navigation";
import { requireUser } from "@/lib/session";
import { getMock, submitMock, timeLeft } from "@/lib/mock";
import { resolveSubject } from "@/lib/study";
import { shortName } from "@/lib/syllabus";
import MockExam from "@/components/MockExam";
import MockResults from "@/components/MockResults";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // AI work in this page's server actions (first-time question banks can take a minute or two)

export default async function MockRunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const found = await getMock(user.id, id);
  if (!found) notFound();
  const { mock, questions } = found;
  const subjects = (await Promise.all(mock.subjects.map((s) => resolveSubject(user.id, s)))).map((s, i) => ({ id: mock.subjects[i], name: s?.name ?? mock.subjects[i] }));

  const left = timeLeft(mock);
  if (!mock.submitted_at && left > 0) {
    return (
      <MockExam
        id={mock.id}
        subjects={subjects.map((s) => ({ id: s.id, name: shortName(s.id, s.name) }))}
        secondsLeft={left}
        answers={mock.answers ?? {}}
        // No answers or explanations until it's submitted.
        questions={questions.map((q) => ({ id: q.id, subject: q.subject, stem: q.stem, options: q.options }))}
      />
    );
  }

  const result = mock.result ?? (await submitMock(user.id, mock.id));
  if (!result) notFound();
  return <MockResults result={result} answers={mock.answers ?? {}} questions={questions} subjects={subjects} />;
}
