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
      <span key={added} className="toast-in inline-flex items-center gap-1 font-medium text-easy">
        <CheckIcon /> {added} card{added === 1 ? "" : "s"} added
      </span>
    ) : position ? (
      `Card ${position.index + 1} of ${position.total}`
    ) : (
      "Front and back"
    );

  const iconButton = "btn-round h-11 w-11";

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

        <div className="space-y-3 px-6 pb-6">
          {/* Both sides of the card, like a folded index card */}
          <div className="overflow-hidden rounded-2xl bg-surface shadow-[0_0_0_1px_var(--line-strong),var(--shadow-xs)]">
            <Face label="Front" hint="Question">
              <textarea
                ref={promptRef}
                aria-label="Question"
                className={faceInput}
                placeholder="What do you want to remember?"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </Face>
            <div className="mx-4 border-t border-dashed border-line-strong" />
            <Face label="Back" hint="Answer">
              <textarea
                aria-label="Answer"
                className={faceInput}
                placeholder="The answer you want to recall"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
              />
            </Face>
          </div>
          {failed && (
            <p role="alert" className="page-in rounded-xl bg-again-soft px-3.5 py-2.5 text-[13px] text-ink-soft ring-1 ring-again/20">
              {failed.message}
            </p>
          )}
        </div>

        <DialogFooter>
          {isNew ? (
            <>
              <span className="mr-auto hidden items-center gap-1 text-[12px] text-faint sm:flex">
                <kbd className="keycap">⌘</kbd>
                <kbd className="keycap">↵</kbd> add &amp; next
              </span>
              <button type="button" className="btn btn-secondary min-h-11 flex-1 rounded-full px-4 sm:flex-none" disabled={!ready} onClick={() => submit(true)}>
                Add &amp; next
              </button>
              <button type="submit" className="btn btn-primary min-h-11 flex-1 rounded-full px-5 sm:flex-none" disabled={!ready}>
                Add card
              </button>
            </>
          ) : (
            <>
              {onDelete && (
                <button
                  type="button"
                  className={`${iconButton} hover:bg-again-soft hover:text-again`}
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
              <button type="submit" className="btn btn-primary ml-auto min-h-11 flex-1 rounded-full px-5 sm:max-w-36" disabled={!ready}>
                Done
              </button>
            </>
          )}
        </DialogFooter>
      </form>
    </dialog>
  );
}

const faceInput =
  "block min-h-[92px] w-full resize-none bg-transparent px-4 pb-3.5 font-display text-[18px] leading-snug tracking-[-0.01em] outline-none placeholder:text-faint";

function Face({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="transition-colors duration-150 focus-within:bg-surface-2/50">
      <p className="flex items-center justify-between px-4 pt-3 pb-1">
        <span className="eyebrow">{label}</span>
        <span className="text-[12px] text-faint">{hint}</span>
      </p>
      {children}
    </div>
  );
}
