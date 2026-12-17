import { notFound } from "next/navigation";
import { getDeck } from "@/lib/data";
import { requireUser } from "@/lib/session";
import DeckEditor from "@/components/DeckEditor";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function EditDeckPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const data = await getDeck(id, user.id);
  if (!data) notFound();

  return (
    <div className="page-in mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col gap-5">
      <PageHeader back={`/deck/${id}`} eyebrow={data.deck.title} title="Edit deck" />
      <DeckEditor
        deckId={id}
        initial={{ title: data.deck.title, description: data.deck.description, questions: data.cards }}
      />
    </div>
  );
}
