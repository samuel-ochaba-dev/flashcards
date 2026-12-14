"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DeckInput } from "@/lib/types";
import { usePageSize } from "@/lib/usePageSize";
import { validateDeck } from "@/lib/format";
import { saveDeck } from "@/app/actions";
import CardDialog, { type CardFields } from "./CardDialog";
import Errors from "./Errors";
import Pager from "./Pager";
import { ChevronRightIcon, PlusIcon } from "./icons";

type EditCard = CardFields & { key: string; id?: string }; // id: existing card (keeps its reminders)

const ROW = 56; // px per card row in the list

let keyCounter = 0;
const newKey = () => `card-${++keyCounter}`;

// Edits a whole deck in the browser; nothing is stored until "Save changes" / "Create deck".
export default function DeckEditor({ deckId, initial }: { deckId: string | null; initial: DeckInput }) {
  const router = useRouter();
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description ?? "");
  const [cards, setCards] = useState<EditCard[]>(() =>
    initial.questions.map((q) => ({ key: newKey(), id: (q as { id?: string }).id, prompt: q.prompt, answer: q.answer })),
  );
  // null = popup closed; { key: null } = adding a new card; { key } = editing that card
  const [dialog, setDialog] = useState<{ key: string | null } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, start] = useTransition();
  const [listRef, pageSize] = usePageSize(ROW);
  const [page, setPage] = useState(0);
  const pages = pageSize ? Math.max(1, Math.ceil(cards.length / pageSize)) : 1;
  const current = Math.min(page, pages - 1);
  const first = pageSize ? current * pageSize : 0;
  const shown = pageSize ? cards.slice(first, first + pageSize) : [];

  const toInput = (): DeckInput => ({
    title,
    description,
    questions: cards.map(({ prompt, answer }) => ({ prompt, answer })),
  });

  const [savedJson] = useState(() =>
    JSON.stringify({
      title: initial.title,
      description: initial.description ?? "",
      questions: initial.questions.map(({ prompt, answer }) => ({ prompt, answer })),
    }),
  );
  const dirty = JSON.stringify(toInput()) !== savedJson;

  // Warn before closing/reloading the tab with unsaved changes.
  useEffect(() => {
    if (!dirty || pending) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, pending]);

  const move = (key: string, dir: -1 | 1) => {
    const i = cards.findIndex((c) => c.key === key);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= cards.length) return;
    const next = [...cards];
    [next[i], next[j]] = [next[j], next[i]];
    setCards(next);
    if (pageSize) setPage(Math.floor(j / pageSize)); // keep the moved card in view
  };

  const remove = (key: string) => {
    if (!confirm("Delete this card?")) return;
    setCards((cs) => cs.filter((c) => c.key !== key));
    setDialog(null);
  };

  const submitCard = (fields: CardFields) => {
    const key = dialog?.key;
    if (key) setCards((cs) => cs.map((c) => (c.key === key ? { ...c, ...fields } : c)));
    else {
      setCards((cs) => [...cs, { key: newKey(), ...fields }]);
      if (pageSize) setPage(Math.floor(cards.length / pageSize)); // show the page with the new card
    }
  };

  const save = () => {
    const { deck, errors } = validateDeck(toInput());
    setErrors(errors);
    if (!deck) return;
    start(async () => {
      const result = await saveDeck(
        deckId,
        deck,
        cards.map((c) => c.id ?? null),
      );
      if (result?.errors.length) setErrors(result.errors);
    });
  };

  const cancel = () => {
    if (dirty && !confirm("Discard your unsaved changes?")) return;
    router.push(deckId ? `/deck/${deckId}` : "/");
  };

  const editingIndex = dialog?.key ? cards.findIndex((c) => c.key === dialog.key) : -1;
  const editing = editingIndex >= 0 ? cards[editingIndex] : undefined;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Grouped fields: deck name + description, one compact box */}
      <section className="card shrink-0 divide-y divide-neutral-100 overflow-hidden dark:divide-neutral-800">
        <input
          className="block h-12 w-full bg-transparent px-4 text-lg font-semibold outline-none placeholder:text-neutral-400 focus:bg-indigo-50/50 dark:focus:bg-indigo-950/30"
          aria-label="Deck name"
          placeholder="Deck name"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          className="block h-11 w-full bg-transparent px-4 outline-none placeholder:text-neutral-400 focus:bg-indigo-50/50 dark:focus:bg-indigo-950/30"
          aria-label="Description"
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </section>

      <div className="flex shrink-0 items-center justify-between gap-2">
        <h2 className="font-semibold">
          Cards <span className="font-normal text-neutral-400">{cards.length}</span>
        </h2>
        {cards.length > 0 && (
          <button className="btn btn-secondary min-h-10 px-3 text-sm" onClick={() => setDialog({ key: null })}>
            <PlusIcon /> Add card
          </button>
        )}
      </div>

      {/* Fills the space left; shows as many cards as fit, with pages for the rest. */}
      <div ref={listRef} className="flex min-h-0 flex-1 flex-col">
        {cards.length === 0 ? (
          <button
            className="flex w-full flex-1 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-neutral-200 px-6 text-neutral-500 transition hover:border-indigo-300 hover:text-indigo-600 dark:border-neutral-800 dark:hover:border-indigo-700"
            onClick={() => setDialog({ key: null })}
          >
            <PlusIcon className="text-xl" />
            <span className="font-medium">Add your first card</span>
          </button>
        ) : (
          <ol className="card divide-y divide-neutral-100 overflow-hidden dark:divide-neutral-800">
            {shown.map((c, n) => {
              const i = first + n;
              return (
                <li key={c.key} style={{ height: ROW }}>
                  {/* Tap a card to edit, move or delete it */}
                  <button
                    className="flex h-full w-full items-center gap-1 pr-3 pl-4 text-left transition outline-none hover:bg-neutral-50 focus-visible:bg-indigo-50 dark:hover:bg-neutral-800/60 dark:focus-visible:bg-indigo-950/40"
                    title="Edit card"
                    onClick={() => setDialog({ key: c.key })}
                  >
                    <span className="w-7 shrink-0 text-sm text-neutral-400 tabular-nums">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{c.prompt}</span>
                      <span className="block truncate text-sm text-neutral-500">{c.answer}</span>
                    </span>
                    <ChevronRightIcon className="text-neutral-300 dark:text-neutral-600" />
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <Pager page={current} pages={pages} onChange={setPage} />
      <Errors errors={errors} />

      <div className="-mx-4 shrink-0 border-t border-neutral-200 px-4 pt-3 dark:border-neutral-800">
        {dirty && deckId && (
          <p className="mb-2 text-center text-xs font-medium text-amber-600 dark:text-amber-400">Unsaved changes</p>
        )}
        <div className="flex gap-3">
          <button className="btn btn-secondary" onClick={cancel}>
            Cancel
          </button>
          <button className="btn btn-primary flex-1" onClick={save} disabled={pending}>
            {pending ? "Saving…" : deckId ? "Save changes" : "Create deck"}
          </button>
        </div>
      </div>

      {dialog && (
        <CardDialog
          heading={editing ? "Edit card" : "New card"}
          initial={editing}
          isNew={!editing}
          position={editing ? { index: editingIndex, total: cards.length } : undefined}
          onMove={editing ? (dir) => move(editing.key, dir) : undefined}
          onDelete={editing ? () => remove(editing.key) : undefined}
          onSubmit={submitCard}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
