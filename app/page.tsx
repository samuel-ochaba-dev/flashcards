import Link from "next/link";
import { db } from "@/lib/supabase";
import { requireUser } from "@/lib/session";
import AccountMenu from "@/components/AccountMenu";
import DeckList, { type DeckRow } from "@/components/DeckList";
import CardStack from "@/components/CardStack";
import Logo from "@/components/Logo";
import NotificationsButton from "@/components/NotificationsButton";
import TodayPanel from "@/components/TodayPanel";
import { PlusIcon } from "@/components/icons";

export const dynamic = "force-dynamic";

const LEARNED_MINUTES = 24 * 60; // a card counts as learned once it's spaced out to a day or more

type Count = { count: number }[];

// Home: what's due today and your decks.
export default async function Home() {
  const user = await requireUser();
  const now = new Date().toISOString();
  const supabase = db();

  // One query: every deck with its card count, how many are due now, and how many are learned.
  const [decksRes, nextRes] = await Promise.all([
    supabase
      .from("decks")
      .select("id, title, description, cards(count), due:cards(count), learned:cards(count)")
      .eq("user_id", user.id)
      .lte("due.due_at", now)
      .gte("learned.interval_minutes", LEARNED_MINUTES)
      .order("created_at", { ascending: false }),
    supabase
      .from("cards")
      .select("due_at, decks!inner(user_id)")
      .eq("decks.user_id", user.id)
      .gt("due_at", now)
      .order("due_at")
      .limit(1)
      .maybeSingle(),
  ]);
  if (decksRes.error) throw new Error(decksRes.error.message);

  const rows = (decksRes.data ?? []) as unknown as {
    id: string;
    title: string;
    description: string | null;
    cards: Count;
    due: Count;
    learned: Count;
  }[];
  const decks: DeckRow[] = rows.map((d) => ({
    id: d.id,
    title: d.title,
    description: d.description,
    count: d.cards[0]?.count ?? 0,
    due: d.due[0]?.count ?? 0,
    learned: d.learned[0]?.count ?? 0,
  }));
  const sum = (k: "count" | "due" | "learned") => decks.reduce((n, d) => n + d[k], 0);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 sm:gap-5">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <Logo />
        <div className="flex items-center gap-1.5">
          <NotificationsButton />
          <AccountMenu name={user.name} />
        </div>
      </header>

      <TodayPanel
        name={user.name}
        due={sum("due")}
        learned={sum("learned")}
        total={sum("count")}
        nextDueAt={(nextRes.data?.due_at as string | undefined) ?? null}
      />

      <section className="flex min-h-0 flex-1 flex-col">
        <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
          <h2 className="font-bold">
            Your decks <span className="ml-1 font-semibold text-muted">{decks.length}</span>
          </h2>
          {decks.length > 0 && (
            <Link href="/new" className="btn btn-primary min-h-10 px-4 text-sm">
              <PlusIcon /> New deck
            </Link>
          )}
        </div>

        {decks.length === 0 ? <EmptyState /> : <DeckList decks={decks} />}
      </section>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="card flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
      <CardStack className="mb-4 [@media(max-height:600px)]:hidden" />
      <p className="text-lg font-bold">Create your first deck</p>
      <p className="max-w-xs text-muted">Write cards or paste a JSON deck. Reminders bring them back right when you&apos;re about to forget.</p>
      <Link href="/new" className="btn btn-primary mt-3">
        <PlusIcon /> New deck
      </Link>
    </div>
  );
}
