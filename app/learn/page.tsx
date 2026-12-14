import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { getProfile, mySubjects, topicStats, topicStatus } from "@/lib/study";
import AccountMenu from "@/components/AccountMenu";
import AppNav from "@/components/AppNav";
import AddCourseButton from "@/components/AddCourse";
import SubjectGrid, { type SubjectCard } from "@/components/SubjectGrid";
import { BookIcon } from "@/components/icons";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // AI work in this page's server actions (first-time question banks can take a minute or two)

export default async function LearnPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (!profile.track) redirect("/welcome");
  const subjects = await mySubjects(profile);
  const stats = await Promise.all(subjects.map((s) => topicStats(user.id, s.id)));

  const cards: SubjectCard[] = subjects.map((s, i) => {
    const statuses = s.topics.map((t) => topicStatus(stats[i][t.id]));
    return {
      id: s.id,
      name: s.name,
      course: !!s.course,
      topics: s.topics.length,
      strong: statuses.filter((x) => x === "strong").length,
      weak: statuses.filter((x) => x === "weak").length,
      started: statuses.filter((x) => x !== "new").length,
    };
  });
  const courses = profile.track === "uni" || profile.track === "other";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Learn</p>
          <h1 className="truncate text-xl leading-tight font-bold sm:text-2xl">{courses ? "Your courses" : "Your subjects"}</h1>
        </div>
        <div className="flex items-center gap-1.5">
          {courses ? (
            <AddCourseButton />
          ) : (
            <Link href="/welcome" className="btn btn-ghost min-h-10 px-3 text-sm">
              Change
            </Link>
          )}
          <AccountMenu name={user.name} />
        </div>
      </header>

      {cards.length ? (
        <SubjectGrid subjects={cards} />
      ) : (
        <div className="card flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
          <span className="mb-2 grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-2xl text-brand-600 ring-1 ring-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/25">
            <BookIcon />
          </span>
          <p className="text-lg font-bold">Add your first course</p>
          <p className="max-w-xs text-muted">Type the course name (e.g. &ldquo;CSC 101 Introduction to Computing&rdquo;), or snap its outline so the topics match yours.</p>
          <div className="mt-3">
            <AddCourseButton big />
          </div>
        </div>
      )}
      <AppNav />
    </div>
  );
}
