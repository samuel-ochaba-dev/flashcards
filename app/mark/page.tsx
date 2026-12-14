import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { getProfile, mySubjects } from "@/lib/study";
import MarkCapture from "@/components/MarkCapture";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // AI work in this page's server actions (first-time question banks can take a minute or two)

export default async function MarkPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (!profile.track) redirect("/welcome");
  const subjects = await mySubjects(profile);
  return <MarkCapture subjects={subjects.map((s) => ({ id: s.id, name: s.name }))} />;
}
