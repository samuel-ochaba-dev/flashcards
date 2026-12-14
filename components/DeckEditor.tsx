"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { DeckInput } from "@/lib/types";
import { usePageSize } from "@/lib/usePageSize";
import { toExportJson, validateDeck } from "@/lib/format";
import { saveDeck } from "@/app/actions";
import CardDialog, { type CardFields } from "./CardDialog";
import Errors from "./Errors";
import Pager from "./Pager";
import { ChevronDownIcon, ChevronUpIcon, CopyIcon, PlusIcon, TrashIcon } from "./icons";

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
  const [copied, setCopied] = useState(false);
  const [exportText, setExportText] = useState<string | null>(null);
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

  const move = (i: number, dir: number) =>
    setCards((cs) => {
      const j = i + dir;
      if (j < 0 || j >= cs.length) return cs;
      const next = [...cs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const remove = (key: string) => {
    if (confirm("Delete this card?")) setCards((cs) => cs.filter((c) => c.key !== key));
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

  const exportJson = async () => {
    const json = toExportJson(toInput());
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setExportText(json); // clipboard blocked: show it so it can be copied by hand
    }
  };

  const editing = dialog?.key ? cards.find((c) => c.key === dialog.key) : undefined;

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
        <div className="flex items-center gap-1">
          {deckId && cards.length > 0 && (
            <button className="btn btn-ghost min-h-10 px-3 text-sm" onClick={exportJson}>
              <CopyIcon /> {copied ? "Copied!" : "Export JSON"}
            </button>
          )}
          <button className="btn btn-secondary min-h-10 px-3 text-sm" onClick={() => setDialog({ key: null })}>
            <PlusIcon /> Add card
          </button>
        </div>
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
                <li key={c.key} style={{ height: ROW }} className="flex items-center gap-1 pr-1 pl-4">
                  <span className="w-7 shrink-0 text-sm text-neutral-400 tabular-nums">{i + 1}</span>
                  <button className="min-w-0 flex-1 text-left" title="Edit card" onClick={() => setDialog({ key: c.key })}>
                    <span className="block truncate font-medium">{c.prompt}</span>
                    <span className="block truncate text-sm text-neutral-500">{c.answer}</span>
                  </button>
                  <button className="btn-icon h-10 w-10" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                    <ChevronUpIcon />
                  </button>
                  <button
                    className="btn-icon h-10 w-10"
                    aria-label="Move down"
                    disabled={i === cards.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ChevronDownIcon />
                  </button>
                  <button
                    className="btn-icon h-10 w-10 hover:text-red-600 dark:hover:text-red-400"
                    aria-label="Delete card"
                    onClick={() => remove(c.key)}
                  >
                    <TrashIcon />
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
          onSubmit={submitCard}
          onClose={() => setDialog(null)}
        />
      )}
      {exportText && <ExportDialog text={exportText} onClose={() => setExportText(null)} />}
    </div>
  );
}

// Shown only if copying to the clipboard is blocked: the JSON, ready to copy by hand.
function ExportDialog({ text, onClose }: { text: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-3xl bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-neutral-950/40 dark:bg-neutral-900 dark:text-neutral-100"
    >
      <div className="flex h-[70dvh] flex-col gap-3 p-5">
        <h2 className="text-lg font-semibold">Copy this JSON</h2>
        <textarea
          readOnly
          className="input min-h-0 flex-1 resize-none font-mono text-sm"
          value={text}
          onFocus={(e) => e.target.select()}
        />
        <button className="btn btn-primary" onClick={() => ref.current?.close()}>
          Done
        </button>
      </div>
    </dialog>
  );
}
