"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon, ChevronUpIcon, TrashIcon, XIcon } from "./icons";

export type CardFields = { prompt: string; answer: string };

// Popup form for one card. Mount it only while open, so it starts fresh every time.
// onSubmit may be async and may return an error message to show.
export default function CardDialog({
  heading,
  initial = { prompt: "", answer: "" },
  isNew,
  position,
  onMove,
  onDelete,
  onSubmit,
  onClose,
}: {
  heading: string;
  initial?: CardFields;
  isNew: boolean;
  position?: { index: number; total: number }; // editing: where the card is in the deck
  onMove?: (dir: -1 | 1) => void;
  onDelete?: () => void;
  onSubmit: (fields: CardFields) => void | string | null | Promise<string | null>;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const [prompt, setPrompt] = useState(initial.prompt);
  const [answer, setAnswer] = useState(initial.answer);
  const [added, setAdded] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = prompt.trim() !== "" && answer.trim() !== "" && !busy;

  useEffect(() => {
    ref.current?.showModal();
    promptRef.current?.focus();
  }, []);

  const close = () => ref.current?.close();

  const submit = async (keepOpen: boolean) => {
    if (!ready) return;
    setBusy(true);
    setError(null);
    const err = await onSubmit({ prompt: prompt.trim(), answer: answer.trim() });
    setBusy(false);
    if (err) return setError(err);
    if (!keepOpen) return close();
    setPrompt("");
    setAnswer("");
    setAdded((n) => n + 1);
    promptRef.current?.focus();
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && close()} // tap outside to close
      className="mx-auto mt-[6vh] w-[calc(100%-1.5rem)] max-w-lg rounded-3xl bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-neutral-950/40 backdrop:backdrop-blur-[2px] sm:my-auto dark:bg-neutral-900 dark:text-neutral-100"
    >
      <form
        className="space-y-4 p-5 sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          submit(false);
        }}
        onKeyDown={(e) => {
          // Cmd/Ctrl + Enter: add and keep going (or save, when editing)
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            submit(isNew);
          }
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold">{heading}</h2>
            {position && (
              <p className="text-sm text-neutral-500">
                Card {position.index + 1} of {position.total}
              </p>
            )}
            {added > 0 && (
              <p className="text-sm text-green-600 dark:text-green-400">
                ✓ {added} card{added === 1 ? "" : "s"} added
              </p>
            )}
          </div>
          <button type="button" className="btn-icon -mr-2" aria-label="Close" onClick={close}>
            <XIcon />
          </button>
        </div>

        <label className="block">
          <span className="label">Question</span>
          <textarea
            ref={promptRef}
            className="input min-h-24 resize-none"
            placeholder="Front of the card"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="label">Answer</span>
          <textarea
            className="input min-h-24 resize-none"
            placeholder="Back of the card"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
          />
        </label>

        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

        <div className="flex items-center gap-2 pt-1">
          {isNew ? (
            <>
              <button type="button" className="btn btn-secondary flex-1" disabled={!ready} onClick={() => submit(true)}>
                Add &amp; next
              </button>
              <button type="submit" className="btn btn-primary flex-1" disabled={!ready}>
                {busy ? "Adding…" : "Add"}
              </button>
            </>
          ) : (
            <>
              {onDelete && (
                <button type="button" className="btn-icon h-12 w-12 hover:text-red-600 dark:hover:text-red-400" aria-label="Delete card" title="Delete card" onClick={onDelete}>
                  <TrashIcon />
                </button>
              )}
              {onMove && position && (
                <>
                  <button type="button" className="btn-icon h-12 w-12" aria-label="Move up" title="Move up" disabled={position.index === 0} onClick={() => onMove(-1)}>
                    <ChevronUpIcon />
                  </button>
                  <button
                    type="button"
                    className="btn-icon h-12 w-12"
                    aria-label="Move down"
                    title="Move down"
                    disabled={position.index === position.total - 1}
                    onClick={() => onMove(1)}
                  >
                    <ChevronDownIcon />
                  </button>
                </>
              )}
              <button type="submit" className="btn btn-primary ml-auto flex-1 sm:max-w-40" disabled={!ready}>
                Done
              </button>
            </>
          )}
        </div>
      </form>
    </dialog>
  );
}
