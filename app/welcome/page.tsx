import { requireUser } from "@/lib/session";
import { getProfile } from "@/lib/study";
import Welcome from "@/components/Welcome";

export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  const user = await requireUser();
  const p = await getProfile(user.id);
  return (
    <Welcome
      name={user.name}
      initial={{ track: p.track, subjects: p.subjects, examDate: p.exam_date, target: p.target_score, adult: p.is_adult, guardianOk: p.guardian_ok }}
    />
  );
}
