import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { getProfile, mySubjects } from "@/lib/study";
import Bring, { type BringMode } from "@/components/Bring";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // AI work in this page's server actions (first-time question banks can take a minute or two)

const MODES: BringMode[] = ["photo", "pdf", "text", "wrong"];

export default async function BringPage({ searchParams }: { searchParams: Promise<{ mode?: string; subject?: string; topic?: string }> }) {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (!profile.track) redirect("/welcome");
  const q = await searchParams;
  const subjects = await mySubjects(profile);
  const subject = subjects.find((s) => s.id === q.subject);
  const topic = subject?.topics.find((t) => t.id === q.topic);
  return (
    <Bring
      mode={MODES.includes(q.mode as BringMode) ? (q.mode as BringMode) : "photo"}
      subjects={subjects.map((s) => ({ id: s.id, name: s.name }))}
      subject={subject?.id ?? null}
      topic={topic ? { id: topic.id, name: topic.name } : null}
    />
  );
}
