import { notFound } from "next/navigation";
import { requireUser } from "@/lib/session";
import { resolveSubject } from "@/lib/study";
import Practice from "@/components/Practice";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // AI work in this page's server actions (first-time question banks can take a minute or two)

export default async function PracticePage({ params }: { params: Promise<{ subject: string; topic: string }> }) {
  const { subject: sid, topic: tid } = await params;
  const user = await requireUser();
  const subject = await resolveSubject(user.id, sid);
  const topic = subject?.topics.find((t) => t.id === tid);
  if (!subject || !topic) notFound();
  return <Practice subject={{ id: subject.id, name: subject.name }} topic={topic} />;
}
