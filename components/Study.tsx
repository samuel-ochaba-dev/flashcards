"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Card, Deck } from "@/lib/types";
import { remindCard, reviewCard } from "@/app/reminder-actions";
import { SCHEDULED_EVENT, formatUntil, type Rating } from "@/lib/schedule";
import AddCardButton from "./AddCardButton";
import BackLink from "./BackLink";
import FitText from "./FitText";
import RatingBar from "./RatingBar";
import RemindDialog from "./RemindDialog";
import { ArrowLeftIcon, ArrowRightIcon, PencilIcon } from "./icons";

export default function Study({ deck, cards }: { deck: Deck; cards: Card[] }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <nav className="grid shrink-0 grid-cols-[5.5rem_1fr_5.5rem] items-center">
        <BackLink />
        <header className="min-w-0 text-center" title={deck.description ? `${deck.title}\n${deck.description}` : deck.title}>
          <h1 className="truncate text-lg leading-tight font-semibold">{deck.title}</h1>
          {deck.description && <p className="truncate text-xs text-neutral-500 dark:text-neutral-400">{deck.description}</p>}
        </header>
        <div className="-mr-2 flex items-center justify-end">
          <AddCardButton deckId={deck.id} deckTitle={deck.title} />
          <Link href={`/deck/${deck.id}/edit`} className="btn-icon" aria-label="Edit deck" title="Edit deck">
            <PencilIcon />
          </Link>
        </div>
      </nav>

      {cards.length === 0 ? (
        <div className="mt-4 flex flex-1 items-center justify-center">
          <div className="card flex w-full flex-col items-center gap-2 px-6 py-12 text-center">
            <p className="text-lg font-semibold">No cards yet</p>
            <p className="mb-4 text-neutral-500">Add your first card to start studying.</p>
            <AddCardButton deckId={deck.id} deckTitle={deck.title} variant="primary" />
          </div>
        </div>
      ) : (
        <Flashcards cards={cards} />
      )}
    </div>
  );
}

function Flashcards({ cards }: { cards: Card[] }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [finished, setFinished] = useState(false);
  const [intervals, setIntervals] = useState<Record<string, number>>({}); // updated after rating
  const [busy, setBusy] = useState(false);
  const [remind, setRemind] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const i = Math.min(index, cards.length - 1);
  const card = cards[i];
  const last = i === cards.length - 1;
  const interval = intervals[card.id] ?? card.interval_minutes ?? 0;

  // After rating / setting a reminder: show when it comes back, then move on.
  const done = (message: string) => {
    window.dispatchEvent(new Event(SCHEDULED_EVENT));
    setNote(message);
    setTimeout(() => setNote(null), 2500);
    if (last) setFinished(true);
    else setIndex(i + 1);
    setFlipped(false);
  };

  const rate = async (rating: Rating) => {
    setBusy(true);
    const r = await reviewCard(card.id, rating);
    setBusy(false);
    if ("error" in r) return setNote(r.error);
    setIntervals((m) => ({ ...m, [card.id]: r.interval }));
    done(`✓ Back ${formatUntil(r.dueAt)}`);
  };

  const remindAt = async (when: Date) => {
    setBusy(true);
    const r = await remindCard(card.id, when.toISOString());
    setBusy(false);
    if ("error" in r) return setNote(r.error);
    done(`⏰ Reminder ${formatUntil(r.dueAt)}`);
  };

  const go = useCallback(
    (dir: number) => {
      setIndex((x) => Math.min(cards.length - 1, Math.max(0, x + dir)));
      setFlipped(false);
    },
    [cards.length],
  );

  const restart = () => {
    setIndex(0);
    setFlipped(false);
    setFinished(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Leave typing (e.g. in the add-card popup) alone.
      const target = e.target as HTMLElement;
      if (finished || target.closest("input, textarea, dialog") || document.querySelector("dialog[open]")) return;
      if (e.key === " ") {
        e.preventDefault();
        if (!e.repeat) setFlipped((f) => !f);
      } else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (flipped && !busy && ["1", "2", "3"].includes(e.key)) rate((["again", "good", "easy"] as const)[Number(e.key) - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const face = "flip-face card flex h-full min-h-0 flex-col px-5 pt-4 pb-5 text-center sm:px-8 sm:pt-5 sm:pb-7";
  const sideLabel = "shrink-0 text-xs font-semibold tracking-widest uppercase";
  const navButton = "btn btn-secondary min-h-13 w-13 shrink-0 px-0";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Progress */}
      <div className="mt-2 mb-3 flex shrink-0 items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
          <div
            className="h-full rounded-full bg-indigo-500 transition-[width] duration-300"
            style={{ width: `${((finished ? cards.length : i + 1) / cards.length) * 100}%` }}
          />
        </div>
        <span className="text-xs font-medium text-neutral-500 tabular-nums">
          {finished ? cards.length : i + 1} / {cards.length}
        </span>
      </div>

      {finished ? (
        <div className="card flex min-h-0 flex-1 flex-col items-center justify-center gap-1 px-6 text-center">
          <p className="text-4xl">🎉</p>
          <p className="mt-2 text-xl font-semibold">All done</p>
          <p className="text-neutral-500">
            You went through all {cards.length} card{cards.length === 1 ? "" : "s"}. Due cards will pop up when it&apos;s time.
          </p>
        </div>
      ) : (
        /* The card takes all the space that's left. */
        <div
          className="flip min-h-0 flex-1 cursor-pointer select-none"
          onClick={() => setFlipped((f) => !f)}
          role="button"
          aria-label={flipped ? "Show question" : "Show answer"}
        >
          {/* key={i}: a new card mounts fresh, so it always starts on its front without animating */}
          <div key={i} className={`flip-inner h-full ${flipped ? "flipped" : ""}`}>
            <div className={face}>
              <span className={`${sideLabel} text-neutral-400`}>Question</span>
              <FitText text={card.prompt} className="font-medium" />
            </div>
            <div className={`${face} flip-back`}>
              <span className={`${sideLabel} text-indigo-500`}>Answer</span>
              <FitText text={card.answer} className="font-bold" />
            </div>
          </div>
        </div>
      )}

      {/* One row of controls: move / show answer, or (answer showing) how well did you know it? */}
      <div className="mt-3 shrink-0">
        {finished ? (
          <div className="flex gap-2">
            <Link href="/" className="btn btn-secondary min-h-13 flex-1">
              Decks
            </Link>
            <button className="btn btn-primary min-h-13 flex-1" onClick={restart}>
              Study again
            </button>
          </div>
        ) : flipped ? (
          <RatingBar interval={interval} busy={busy} onRate={rate} onRemind={() => setRemind(true)} />
        ) : (
          <div className="flex gap-2">
            <button
              className={navButton}
              aria-label="Previous card"
              disabled={i === 0}
              onClick={(e) => {
                e.currentTarget.blur();
                go(-1);
              }}
            >
              <ArrowLeftIcon />
            </button>
            <button className="btn btn-primary min-h-13 flex-1" onClick={() => setFlipped(true)}>
              Show answer
            </button>
            <button
              className={navButton}
              aria-label="Next card"
              disabled={last}
              onClick={(e) => {
                e.currentTarget.blur();
                go(1);
              }}
            >
              <ArrowRightIcon />
            </button>
          </div>
        )}
        <p className={`mt-2 h-4 text-center text-xs text-neutral-500 dark:text-neutral-400 ${note ? "" : "hidden sm:block"}`}>
          {note ?? (
            <span className="hidden text-neutral-400 sm:inline dark:text-neutral-500">
              {finished ? "" : flipped ? "Rate with 1 · 2 · 3 · Space to flip back" : "Space to flip · ← → to move"}
            </span>
          )}
        </p>
      </div>
      {remind && <RemindDialog onPick={remindAt} onClose={() => setRemind(false)} />}
    </div>
  );
}
