"use client";

import { useEffect, useRef, useState } from "react";
import { DialogFooter, DialogHeader, dialogClass } from "./Dialog";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, PencilIcon, PlusIcon, TrashIcon } from "./icons";

export type CardFields = { prompt: string; answer: string };
// A card that couldn't be saved: the message to show, and its text to put back in the form.
export type FailedCard = { fields: CardFields; message: string };

// Popup form for one card. Mount it only while open, so it starts fresh every time.
// onSubmit never waits: the form clears at once (saving, if any, is the caller's job, in the background).
// If a save fails later, the caller passes `failed`; its text goes back into the form if the form is empty.
export default function CardDialog({
  heading,
  initial = { prompt: "", answer: "" },
  isNew,
  position,
  onMove,
  onDelete,
  onSubmit,
  onClose,
  failed = null,
}: {
  heading: string;
  initial?: CardFields;
  isNew: boolean;
  position?: { index: number; total: number }; // editing: where the card is in the deck
  onMove?: (dir: -1 | 1) => void;
  onDelete?: () => void;
  onSubmit: (fields: CardFields) => void;
  onClose: () => void;
  failed?: FailedCard | null;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const [prompt, setPrompt] = useState(initial.prompt);
  const [answer, setAnswer] = useState(initial.answer);
  const [added, setAdded] = useState(0);
  const ready = prompt.trim() !== "" && answer.trim() !== "";

  // A new failure while open: put that card back, unless something is already being typed.
  const [seenFailure, setSeenFailure] = useState(failed);
  if (failed !== seenFailure) {
    setSeenFailure(failed);
    if (failed && !prompt.trim() && !answer.trim()) {
      setPrompt(failed.fields.prompt);
      setAnswer(failed.fields.answer);
    }
  }

  useEffect(() => {
    ref.current?.showModal();
    promptRef.current?.focus();
  }, []);

  const close = () => ref.current?.close();

  const submit = (keepOpen: boolean) => {
    if (!ready) return;
    onSubmit({ prompt: prompt.trim(), answer: answer.trim() });
    if (!keepOpen) return close();
    setPrompt("");
    setAnswer("");
    setAdded((n) => n + 1);
    promptRef.current?.focus();
  };

  const subtitle =
    added > 0 ? (
      <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
        <CheckIcon /> {added} card{added === 1 ? "" : "s"} added
      </span>
    ) : position ? (
      `Card ${position.index + 1} of ${position.total}`
    ) : (
      "Question on the front, answer on the back"
    );

  const iconButton = "btn-icon h-11 w-11 bg-surface ring-1 ring-line";

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && close()} // tap outside to close
      className={dialogClass("max-w-lg", "mx-auto mt-[6vh] sm:my-auto")}
    >
      <form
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
        <DialogHeader icon={isNew ? <PlusIcon /> : <PencilIcon />} title={heading} subtitle={subtitle} onClose={close} />

        <div className="space-y-3 px-5 pb-5">
          <Field label="Question" tag="Front">
            <textarea
              ref={promptRef}
              className="input min-h-24 resize-none"
              placeholder="What do you want to remember?"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
          </Field>
          <Field label="Answer" tag="Back">
            <textarea
              className="input min-h-24 resize-none"
              placeholder="The answer you want to recall"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
            />
          </Field>
          {failed && (
            <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
              {failed.message}
            </p>
          )}
        </div>

        <DialogFooter>
          {isNew ? (
            <>
              <span className="mr-auto hidden text-xs text-muted sm:inline">⌘/Ctrl + Enter: add &amp; next</span>
              <button type="button" className="btn btn-secondary min-h-11 flex-1 px-4 sm:flex-none" disabled={!ready} onClick={() => submit(true)}>
                Add &amp; next
              </button>
              <button type="submit" className="btn btn-primary min-h-11 flex-1 px-5 sm:flex-none" disabled={!ready}>
                Add card
              </button>
            </>
          ) : (
            <>
              {onDelete && (
                <button
                  type="button"
                  className={`${iconButton} hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400`}
                  aria-label="Delete card"
                  title="Delete card"
                  onClick={onDelete}
                >
                  <TrashIcon />
                </button>
              )}
              {onMove && position && (
                <>
                  <button type="button" className={iconButton} aria-label="Move up" title="Move up" disabled={position.index === 0} onClick={() => onMove(-1)}>
                    <ChevronUpIcon />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    aria-label="Move down"
                    title="Move down"
                    disabled={position.index === position.total - 1}
                    onClick={() => onMove(1)}
                  >
                    <ChevronDownIcon />
                  </button>
                </>
              )}
              <button type="submit" className="btn btn-primary ml-auto min-h-11 flex-1 px-5 sm:max-w-36" disabled={!ready}>
                Done
              </button>
            </>
          )}
        </DialogFooter>
      </form>
    </dialog>
  );
}

function Field({ label, tag, children }: { label: string; tag: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between">
        <span className="text-sm font-semibold">{label}</span>
        <span className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">{tag}</span>
      </span>
      {children}
    </label>
  );
}
