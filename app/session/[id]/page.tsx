import { notFound } from "next/navigation";
import { requireUser } from "@/lib/session";
import { loadSession, viewOf } from "@/lib/tutor";
import { resolveSubject, subjectName } from "@/lib/study";
import Tutor from "@/components/Tutor";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // AI work in this page's server actions (first-time question banks can take a minute or two)

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const session = await loadSession(user.id, id);
  if (!session) notFound();
  const s = session.state;
  const subject = s.subject ? ((await resolveSubject(user.id, s.subject))?.name ?? subjectName(s.subject)) : null;
  return <Tutor id={id} initial={viewOf(s)} subjectName={subject} />;
}
