import { notFound } from "next/navigation";
import { requireUser } from "@/lib/session";
import { resolveSubject, topicStats, topicStatus } from "@/lib/study";
import Topics, { type TopicRow } from "@/components/Topics";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // AI work in this page's server actions (first-time question banks can take a minute or two)

export default async function SubjectPage({ params, searchParams }: { params: Promise<{ subject: string }>; searchParams: Promise<{ topic?: string }> }) {
  const [{ subject: id }, { topic }] = await Promise.all([params, searchParams]);
  const user = await requireUser();
  const subject = await resolveSubject(user.id, id);
  if (!subject) notFound();
  const stats = await topicStats(user.id, subject.id);
  const rows: TopicRow[] = subject.topics.map((t) => {
    const s = stats[t.id];
    return { id: t.id, name: t.name, status: topicStatus(s), attempts: s?.attempts ?? 0, correct: s?.correct ?? 0, studied: s?.studied ?? 0 };
  });
  return <Topics subject={{ id: subject.id, name: subject.name, course: !!subject.course }} topics={rows} open={topic ?? null} />;
}
