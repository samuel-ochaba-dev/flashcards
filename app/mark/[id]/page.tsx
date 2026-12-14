import { notFound } from "next/navigation";
import { requireUser } from "@/lib/session";
import { getMaterial, resolveSubject } from "@/lib/study";
import type { MarkT } from "@/lib/ai/tasks";
import MarkResult from "@/components/MarkResult";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // AI work in this page's server actions (first-time question banks can take a minute or two)

export default async function MarkResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const m = await getMaterial(user.id, id);
  if (!m || m.kind !== "theory" || !m.result) notFound();
  const subject = m.subject ? await resolveSubject(user.id, m.subject) : null;
  return <MarkResult id={id} mark={m.result as MarkT} subject={subject ? { id: subject.id, name: subject.name } : null} />;
}
