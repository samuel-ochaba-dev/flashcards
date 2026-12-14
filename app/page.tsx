import Link from "next/link";
import { db } from "@/lib/supabase";
import { requireUser } from "@/lib/session";
import { logout } from "./actions";
import DeckList from "@/components/DeckList";
import { PlusIcon } from "@/components/icons";
import NotificationsButton from "@/components/NotificationsButton";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await requireUser();
  const { data, error } = await db()
    .from("decks")
    .select("id, title, description, cards(count)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const decks = ((data ?? []) as unknown as { id: string; title: string; description: string | null; cards: { count: number }[] }[]).map(
    (d) => ({ id: d.id, title: d.title, description: d.description, count: d.cards[0]?.count ?? 0 }),
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="mb-5 flex shrink-0 items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Decks</h1>
        <div className="flex items-center gap-1">
          <NotificationsButton />
          {decks.length > 0 && (
            <Link href="/new" className="btn btn-primary">
              <PlusIcon /> New deck
            </Link>
          )}
        </div>
      </header>

      {decks.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="card flex w-full flex-col items-center gap-2 px-6 py-12 text-center">
            <p className="text-lg font-semibold">No decks yet</p>
            <p className="mb-4 text-neutral-500">Create a deck, add some cards, and start studying.</p>
            <Link href="/new" className="btn btn-primary">
              <PlusIcon /> Create your first deck
            </Link>
          </div>
        </div>
      ) : (
        <DeckList decks={decks} />
      )}

      <form action={logout} className="flex shrink-0 items-center justify-center gap-2 pt-2 text-sm text-neutral-400">
        <span>
          Signed in as <span className="font-medium text-neutral-600 dark:text-neutral-300">{user.name}</span>
        </span>
        <span aria-hidden>·</span>
        <button className="min-h-9 transition hover:text-neutral-700 dark:hover:text-neutral-200">Log out</button>
      </form>
    </div>
  );
}
