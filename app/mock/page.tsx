import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { requireUser } from "@/lib/session";
import { getProfile, mySubjects } from "@/lib/study";
import { timeLeft, type MockResult } from "@/lib/mock";
import AccountMenu from "@/components/AccountMenu";
import AppNav from "@/components/AppNav";
import MockSetup, { type PastMock } from "@/components/MockSetup";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // AI work in this page's server actions (first-time question banks can take a minute or two)

export default async function MockPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (!profile.track) redirect("/welcome");
  const [subjects, past] = await Promise.all([
    mySubjects(profile),
    db()
      .from("mocks")
      .select("id, subjects, started_at, duration_seconds, submitted_at, result, question_ids")
      .eq("user_id", user.id)
      .order("started_at", { ascending: false })
      .limit(30),
  ]);
  const names = new Map(subjects.map((s) => [s.id, s.name]));
  const mocks: PastMock[] = (past.data ?? []).map((m) => {
    const r = m.result as MockResult | null;
    return {
      id: m.id,
      when: m.started_at,
      subjects: (m.subjects as string[]).map((id) => names.get(id) ?? id),
      questions: (m.question_ids as string[]).length,
      score: r ? (r.outOf === 100 ? `${r.score}%` : `${r.score} / ${r.outOf}`) : null,
      live: !m.submitted_at && timeLeft(m) > 0,
    };
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Exams</p>
          <h1 className="text-xl leading-tight font-bold sm:text-2xl">Mock exam</h1>
        </div>
        <AccountMenu name={user.name} />
      </header>
      <MockSetup track={profile.track} subjects={subjects.map((s) => ({ id: s.id, name: s.name }))} past={mocks} />
      <AppNav />
    </div>
  );
}
