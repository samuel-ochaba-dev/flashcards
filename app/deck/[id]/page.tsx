import { notFound } from "next/navigation";
import { getDeck } from "@/lib/data";
import { requireUser } from "@/lib/session";
import Study from "@/components/Study";

export const dynamic = "force-dynamic";

export default async function StudyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const data = await getDeck(id, user.id);
  if (!data) notFound();
  return <Study deck={data.deck} cards={data.cards} />;
}
