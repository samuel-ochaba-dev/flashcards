import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { requireUser } from "@/lib/session";
import { getProfile, mySubjects, topicStats, topicStatus } from "@/lib/study";
import { activeSession } from "@/lib/tutor";
import { trackById } from "@/lib/syllabus";
import AccountMenu from "@/components/AccountMenu";
import AppNav from "@/components/AppNav";
import Logo from "@/components/Logo";
import NotificationsButton from "@/components/NotificationsButton";
import ReviewNowButton from "@/components/ReviewNowButton";
import { BookIcon, CameraIcon, ChevronRightIcon, FileIcon, HelpIcon, SparkIcon, TimerIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (!profile.track) redirect("/welcome");

  const now = new Date().toISOString();
  const [dueRes, session, subjects] = await Promise.all([
    db().from("cards").select("id, decks!inner(user_id)", { count: "exact", head: true }).eq("decks.user_id", user.id).lte("due_at", now),
    activeSession(user.id),
    mySubjects(profile),
  ]);
  const due = dueRes.count ?? 0;

  // Up next: the first weak topic, else the first untouched one, across your subjects.
  const stats = await Promise.all(subjects.slice(0, 5).map((s) => topicStats(user.id, s.id)));
  let next: { subject: string; subjectName: string; topic: string; name: string; why: string } | null = null;
  for (const want of ["weak", "new"] as const) {
    for (const [i, s] of subjects.slice(0, 5).entries()) {
      const t = s.topics.find((x) => topicStatus(stats[i][x.id]) === want);
      if (t) {
        next = { subject: s.id, subjectName: s.name, topic: t.id, name: t.name, why: want === "weak" ? "You've been missing questions here" : "Not started yet" };
        break;
      }
    }
    if (next) break;
  }

  const track = trackById(profile.track);
  const days = profile.exam_date ? Math.ceil((new Date(profile.exam_date).getTime() - Date.now()) / 864e5) : null;
  const countdown = days !== null && days >= 0 ? `${track?.name} · ${days === 0 ? "today" : `${days} day${days === 1 ? "" : "s"} to go`}` : track?.name;
  const writes = profile.track === "waec" || profile.track === "neco" || profile.track === "uni";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <Logo />
        <div className="flex items-center gap-1.5">
          <NotificationsButton />
          <AccountMenu name={user.name} />
        </div>
      </header>

      <div className="mt-4 flex min-h-0 flex-1 flex-col gap-3 overflow-hidden sm:mt-5 sm:gap-4">
        {/* Hero: the one main action */}
        <section className="relative shrink-0 overflow-hidden rounded-2xl bg-linear-to-br from-brand-600 via-brand-600 to-fuchsia-600 p-5 text-white shadow-[0_12px_32px_-12px_rgb(82_70_229/0.55)] sm:p-6">
          <div aria-hidden className="pointer-events-none absolute -top-20 -right-12 h-56 w-56 rounded-full bg-white/15 blur-3xl" />
          <p className="relative text-xs font-bold tracking-[0.08em] text-white/75 uppercase">{countdown}</p>
          <h2 className="relative mt-1 text-xl leading-tight font-bold sm:text-2xl">What are you studying today?</h2>
          <p className="relative mt-1 hidden text-sm text-white/80 sm:block">
            Snap a page, your notes or a question you got wrong. The tutor checks you really understand it and fixes what&apos;s missing underneath.
          </p>
          <div className="relative mt-4 flex flex-wrap gap-2">
            <Link href="/bring" className="btn min-h-11 bg-white px-4 text-brand-700 shadow-sm hover:bg-white/90">
              <CameraIcon /> Bring something to study
            </Link>
            {due > 0 && <ReviewNowButton count={due} />}
          </div>
        </section>

        {session && (
          <Link href={`/session/${session.id}`} className="card card-hover flex shrink-0 items-center gap-3 p-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-lg text-amber-600 ring-1 ring-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/25">
              <SparkIcon />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-muted">Continue studying</span>
              <span className="block truncate font-semibold">{session.title}</span>
            </span>
            <ChevronRightIcon className="text-muted" />
          </Link>
        )}

        {next && (
          <Link href={`/learn/${next.subject}?topic=${next.topic}`} className="card card-hover flex shrink-0 items-center gap-3 p-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-lg text-brand-600 ring-1 ring-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/25">
              <BookIcon />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold text-muted">
                Up next · {next.subjectName} · {next.why}
              </span>
              <span className="block truncate font-semibold">{next.name}</span>
            </span>
            <ChevronRightIcon className="text-muted" />
          </Link>
        )}

        <div className="grid min-h-0 shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-4 [@media(max-height:620px)]:hidden">
          <Quick href="/bring?mode=wrong" icon={<HelpIcon />} title="Got one wrong?" text="Find out why" />
          <Quick href="/mock" icon={<TimerIcon />} title="Mock exam" text="Timed, like the real CBT" />
          {writes ? (
            <Quick href="/mark" icon={<FileIcon />} title="Mark my answer" text="Theory, like an examiner" />
          ) : (
            <Quick href="/bring?mode=photo" icon={<CameraIcon />} title="Snap a page" text="Textbook or notes" />
          )}
          <Quick href="/learn" icon={<SparkIcon />} title="Your syllabus" text="See what's left" />
        </div>
      </div>

      <AppNav />
    </div>
  );
}

function Quick({ href, icon, title, text }: { href: string; icon: React.ReactNode; title: string; text: string }) {
  return (
    <Link href={href} className="card card-hover flex items-center gap-2.5 p-3 sm:flex-col sm:items-start sm:p-4">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-lg text-muted ring-1 ring-line">{icon}</span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{title}</span>
        <span className="block truncate text-xs text-muted">{text}</span>
      </span>
    </Link>
  );
}
