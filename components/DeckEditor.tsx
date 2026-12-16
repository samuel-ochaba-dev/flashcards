"use client";

import { memo, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DeckInput } from "@/lib/types";
import { usePageSize } from "@/lib/usePageSize";
import { validateDeck } from "@/lib/format";
import { saveDeck } from "@/app/actions";
import { accentFor, initialOf } from "@/lib/accent";
import { useConfirm } from "./Confirm";
import CardDialog, { type CardFields } from "./CardDialog";
import Errors from "./Errors";
import Pager from "./Pager";
import { CheckIcon, ChevronRightIcon, PlusIcon } from "./icons";

type EditCard = CardFields & { key: string; id?: string }; // id: existing card (keeps its reminders)

const ROW = 60; // px per card row in the list

let keyCounter = 0;
const newKey = () => `card-${++keyCounter}`;

// Edits a whole deck in the browser; nothing is stored until "Save changes" / "Create deck".
export default function DeckEditor({ deckId, initial }: { deckId: string | null; initial: DeckInput }) {
  const router = useRouter();
  const confirm = useConfirm();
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

  // Unsaved changes? The card list is only compared when it changes, not on every keystroke in the name.
  const cardsChanged = useMemo(
    () =>
      cards.length !== initial.questions.length ||
      cards.some((c, i) => c.prompt !== initial.questions[i].prompt || c.answer !== initial.questions[i].answer),
    [cards, initial.questions],
  );
  const dirty = cardsChanged || title !== initial.title || description !== (initial.description ?? "");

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

  const remove = async (key: string) => {
    const ok = await confirm({ title: "Delete this card?", message: "It's removed when you save the deck.", confirmLabel: "Delete card", danger: true });
    if (!ok) return;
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

  const cancel = async () => {
    if (dirty && !(await confirm({ title: "Discard changes?", message: "Your edits to this deck haven't been saved.", confirmLabel: "Discard", cancelLabel: "Keep editing", danger: true }))) return;
    router.push(deckId ? `/deck/${deckId}` : "/");
  };

  const editingIndex = dialog?.key ? cards.findIndex((c) => c.key === dialog.key) : -1;
  const editing = editingIndex >= 0 ? cards[editingIndex] : undefined;

  const accent = deckId ? accentFor(deckId) : null;
  const status = dirty && deckId ? "unsaved" : deckId ? "saved" : "new";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {/* Deck details: name + description next to the deck's tile */}
      <section className="card flex shrink-0 items-center gap-3 py-2 pr-2 pl-3">
        <span
          aria-hidden
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-lg font-bold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] ${accent ? "" : "bg-linear-to-br from-brand-500 to-fuchsia-600"}`}
          style={accent ? { background: `linear-gradient(135deg, ${accent}, color-mix(in oklab, ${accent} 70%, black))` } : undefined}
        >
          {title.trim() ? initialOf(title) : <PlusIcon />}
        </span>
        <div className="min-w-0 flex-1">
          <input
            className="block h-9 w-full rounded-lg bg-transparent px-2 text-lg font-bold outline-none placeholder:font-semibold placeholder:text-muted/60 focus:bg-surface-2"
            aria-label="Deck name"
            placeholder="Deck name"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            className="block h-8 w-full rounded-lg bg-transparent px-2 text-sm text-muted outline-none placeholder:text-muted/60 focus:bg-surface-2 focus:text-ink"
            aria-label="Description"
            placeholder="Add a description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </section>

      <div className="flex shrink-0 items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-bold">
          Cards <span className="chip bg-ink/6 text-muted tabular-nums">{cards.length}</span>
        </h2>
        {cards.length > 0 && (
          <button className="btn btn-secondary min-h-10 px-3.5 text-sm" onClick={() => setDialog({ key: null })}>
            <PlusIcon /> Add card
          </button>
        )}
      </div>

      {/* Fills the space left; shows as many cards as fit, with pages for the rest. */}
      <div ref={listRef} className="flex min-h-0 flex-1 flex-col">
        {cards.length === 0 ? (
          <button
            className="group flex w-full flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-ink/12 bg-surface/50 px-6 text-muted transition hover:border-brand-400 hover:bg-brand-50/40 dark:hover:bg-brand-500/5"
            onClick={() => setDialog({ key: null })}
          >
            <span className="mb-2 grid h-12 w-12 place-items-center rounded-2xl bg-brand-600 text-xl text-white shadow-[0_8px_20px_-8px_rgb(82_70_229/0.7)] transition group-hover:scale-105 dark:bg-brand-500">
              <PlusIcon />
            </span>
            <span className="font-semibold text-ink">Add your first card</span>
            <span className="text-sm">A question on the front, the answer on the back.</span>
          </button>
        ) : (
          <ol className="card divide-y divide-line overflow-hidden">
            {shown.map((c, n) => (
              <CardRow key={c.key} card={c} number={first + n + 1} onOpen={setDialog} />
            ))}
          </ol>
        )}
      </div>

      <Pager page={current} pages={pages} onChange={setPage} />
      <Errors errors={errors} />

      {/* Save bar */}
      <div className="card flex shrink-0 items-center gap-2 p-2 pl-3.5">
        <p className="flex min-w-0 flex-1 items-center gap-2 text-xs font-semibold">
          {status === "unsaved" ? (
            <>
              <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500 shadow-[0_0_0_3px_rgb(245_158_11/0.2)]" />
              <span className="truncate text-amber-700 dark:text-amber-400">
                Unsaved<span className="hidden sm:inline"> changes</span>
              </span>
            </>
          ) : status === "saved" ? (
            <span className="flex items-center gap-1 truncate text-muted">
              <CheckIcon className="text-emerald-500" /> Saved
            </span>
          ) : (
            <span className="truncate text-muted">
              {cards.length} card{cards.length === 1 ? "" : "s"}
            </span>
          )}
        </p>
        <button className="btn btn-ghost min-h-11 px-3.5" onClick={cancel}>
          Cancel
        </button>
        <button className="btn btn-primary min-h-11 px-5" onClick={save} disabled={pending}>
          {pending ? "Saving…" : deckId ? "Save changes" : "Create deck"}
        </button>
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

// One card in the list; tap it to edit, move or delete it. Memoized: typing in the deck name doesn't re-render the list.
const CardRow = memo(function CardRow({ card: c, number, onOpen }: { card: EditCard; number: number; onOpen: (d: { key: string }) => void }) {
  return (
    <li style={{ height: ROW }}>
      <button
        className="group flex h-full w-full items-center gap-3 pr-3 pl-3.5 text-left transition outline-none hover:bg-surface-2 focus-visible:bg-brand-50 dark:focus-visible:bg-brand-950/40"
        title="Edit card"
        onClick={() => onOpen({ key: c.key })}
      >
        <span className="grid h-7 min-w-7 shrink-0 place-items-center rounded-lg bg-surface-2 px-1 text-xs font-bold text-muted tabular-nums ring-1 ring-line">
          {number}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] leading-snug font-semibold">{c.prompt}</span>
          <span className="block truncate text-sm leading-snug text-muted">{c.answer}</span>
        </span>
        <ChevronRightIcon className="text-muted/50 transition group-hover:translate-x-0.5 group-hover:text-muted" />
      </button>
    </li>
  );
});
