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

  const accent = deckId ? accentFor(deckId) : "var(--ink)";
  const status = dirty && deckId ? "unsaved" : deckId ? "saved" : "new";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {/* Deck details: a big serif name, like the title page of a notebook */}
      <section className="flex shrink-0 items-start gap-4 border-b border-line pb-4">
        <span
          aria-hidden
          className="mt-0.5 grid h-12 w-12 shrink-0 place-items-center rounded-xl font-display text-[22px] font-medium"
          style={{ color: accent, background: `color-mix(in oklab, ${accent} 9%, var(--surface))`, boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${accent} 20%, transparent)` }}
        >
          {title.trim() ? initialOf(title) : <PlusIcon className="text-[18px]" />}
        </span>
        <div className="min-w-0 flex-1">
          <input
            className="block h-11 w-full rounded-lg bg-transparent font-display text-[26px] font-medium tracking-[-0.018em] outline-none placeholder:text-faint sm:text-[30px]"
            aria-label="Deck name"
            placeholder="Untitled deck"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            className="block h-7 w-full rounded-lg bg-transparent text-[14px] text-muted outline-none placeholder:text-faint focus:text-ink"
            aria-label="Description"
            placeholder="Add a short description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </section>

      <div className="flex shrink-0 items-center justify-between gap-2">
        <h2 className="flex items-baseline gap-2">
          <span className="eyebrow">Cards</span>
          <span className="text-[13px] text-muted tabular-nums">{cards.length}</span>
        </h2>
        {cards.length > 0 && (
          <button className="btn btn-secondary min-h-9 rounded-full px-3.5 text-[13.5px]" onClick={() => setDialog({ key: null })}>
            <PlusIcon /> Add card
          </button>
        )}
      </div>

      {/* Fills the space left; shows as many cards as fit, with pages for the rest. */}
      <div ref={listRef} className="flex min-h-0 flex-1 flex-col">
        {cards.length === 0 ? (
          <button
            className="group flex w-full flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-[20px] border border-dashed border-line-strong px-6 text-muted transition-colors duration-200 hover:border-ink/30 hover:bg-surface/60"
            onClick={() => setDialog({ key: null })}
          >
            <span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-ink text-[20px] text-on-ink transition-transform duration-200 group-hover:scale-105">
              <PlusIcon />
            </span>
            <span className="font-display text-[22px] tracking-[-0.015em] text-ink">Add your first card</span>
            <span className="text-[13.5px]">A question on the front, the answer on the back.</span>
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
      <div className="card flex shrink-0 items-center gap-2 rounded-full p-1.5 pl-5">
        <p className="flex min-w-0 flex-1 items-center gap-2 text-[13px]">
          {status === "unsaved" ? (
            <>
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ember" />
              <span className="truncate text-ink-soft">
                Unsaved<span className="hidden sm:inline"> changes</span>
              </span>
            </>
          ) : status === "saved" ? (
            <span className="flex items-center gap-1.5 truncate text-muted">
              <CheckIcon className="text-easy" /> Saved
            </span>
          ) : (
            <span className="truncate text-muted tabular-nums">
              {cards.length} card{cards.length === 1 ? "" : "s"}
            </span>
          )}
        </p>
        <button className="btn btn-ghost min-h-10 rounded-full px-4 text-[14px]" onClick={cancel}>
          Cancel
        </button>
        <button className="btn btn-primary min-h-10 rounded-full px-5 text-[14px]" onClick={save} disabled={pending}>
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
        className="group flex h-full w-full cursor-pointer items-center gap-4 pr-3 pl-4 text-left transition-colors duration-150 hover:bg-surface-2/70 focus-visible:-outline-offset-2"
        title="Edit card"
        onClick={() => onOpen({ key: c.key })}
      >
        <span className="w-6 shrink-0 text-right font-display text-[15px] text-faint italic tabular-nums">{number}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] leading-snug font-medium">{c.prompt}</span>
          <span className="block truncate text-[13.5px] leading-snug text-muted">{c.answer}</span>
        </span>
        <ChevronRightIcon className="text-faint transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-muted" />
      </button>
    </li>
  );
});
