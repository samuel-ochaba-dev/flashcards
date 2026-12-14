import BackLink from "@/components/BackLink";
import { notFound } from "next/navigation";
import { getDeck } from "@/lib/data";
import { requireUser } from "@/lib/session";
import DeckEditor from "@/components/DeckEditor";

export const dynamic = "force-dynamic";

export default async function EditDeckPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const data = await getDeck(id, user.id);
  if (!data) notFound();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-3 flex shrink-0 items-center gap-1">
        <BackLink href={`/deck/${id}`} />
        <h1 className="text-2xl font-bold tracking-tight">Edit deck</h1>
      </div>
      <DeckEditor
        deckId={id}
        initial={{ title: data.deck.title, description: data.deck.description, questions: data.cards }}
      />
    </div>
  );
}
