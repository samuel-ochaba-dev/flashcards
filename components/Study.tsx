"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Card, Deck } from "@/lib/types";
import { remindCard, reviewCard } from "@/app/reminder-actions";
import { accentFor, initialOf } from "@/lib/accent";
import { formatInterval, formatUntil, nextDelayMinutes, nextInterval, type Rating } from "@/lib/schedule";
import { useSaveQueue } from "@/lib/useSaveQueue";
import AddCardButton from "./AddCardButton";
import CardStack from "./CardStack";
import FlipCard from "./FlipCard";
import PageHeader from "./PageHeader";
import RatingBar from "./RatingBar";
import RemindDialog from "./RemindDialog";
import { AlertIcon, ArrowLeftIcon, ArrowRightIcon, CheckIcon, PencilIcon } from "./icons";

export default function Study({ deck, cards }: { deck: Deck; cards: Card[] }) {
  const accent = accentFor(deck.id);
  return (
    <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col">
      <PageHeader
        back="/cards"
        eyebrow={`Studying · ${cards.length} card${cards.length === 1 ? "" : "s"}`}
        title={deck.title}
        subtitle={deck.description}
        tile={
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-base font-bold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]"
            style={{ background: `linear-gradient(135deg, ${accent}, color-mix(in oklab, ${accent} 70%, black))` }}
            aria-hidden
          >
            {initialOf(deck.title)}
          </span>
        }
        actions={
          <>
            <AddCardButton deckId={deck.id} deckTitle={deck.title} />
            <Link href={`/deck/${deck.id}/edit`} className="btn-icon" aria-label="Edit deck" title="Edit deck">
              <PencilIcon />
            </Link>
          </>
        }
      />

      {cards.length === 0 ? (
        <div className="mt-4 flex min-h-0 flex-1">
          <div className="card flex w-full flex-col items-center justify-center gap-2 px-6 text-center">
            <CardStack className="mb-3 [@media(max-height:560px)]:hidden" />
            <p className="text-lg font-bold">This deck is empty</p>
            <p className="mb-3 max-w-xs text-muted">Add a few cards: a question on the front, the answer on the back.</p>
            <AddCardButton deckId={deck.id} deckTitle={deck.title} variant="primary" />
          </div>
        </div>
      ) : (
        <Flashcards cards={cards} accent={accent} />
      )}
    </div>
  );
}

type Tally = Record<Rating, number>;

function Flashcards({ cards, accent }: { cards: Card[]; accent: string }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [finished, setFinished] = useState(false);
  const [intervals, setIntervals] = useState<Record<string, number>>({}); // updated after rating
  const [tally, setTally] = useState<Tally>({ again: 0, good: 0, easy: 0 });
  const [remind, setRemind] = useState(false);
  const [note, setNote] = useState<{ text: string; ok: boolean } | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const i = Math.min(index, cards.length - 1);
  const card = cards[i];
  const last = i === cards.length - 1;
  const interval = intervals[card.id] ?? card.interval_minutes ?? 0;

  const errorUntil = useRef(0);
  const flash = (text: string, ok: boolean) => {
    if (ok && Date.now() < errorUntil.current) return; // keep a save error on screen long enough to read
    if (!ok) errorUntil.current = Date.now() + 5000;
    clearTimeout(noteTimer.current);
    setNote({ text, ok });
    noteTimer.current = setTimeout(() => setNote(null), ok ? 1800 : 5000);
  };
  useEffect(() => () => clearTimeout(noteTimer.current), []);

  // Saves happen in the background: the next card shows at once. If a save fails, say which card.
  const save = useSaveQueue((message) => flash(message, false));

  // After rating / setting a reminder: show when it comes back, then move on straight away.
  const done = (message: string) => {
    flash(message, true);
    if (last) setFinished(true);
    else setIndex(i + 1);
    setFlipped(false);
  };

  const rate = (rating: Rating) => {
    const id = card.id;
    const n = i + 1;
    setIntervals((m) => ({ ...m, [id]: nextInterval(interval, rating) }));
    setTally((t) => ({ ...t, [rating]: t[rating] + 1 }));
    save(async () => {
      const r = await reviewCard(id, rating);
      return "error" in r ? { error: `Card #${n} wasn't saved: ${r.error}` } : r;
    });
    done(`Back in ${formatInterval(nextDelayMinutes(interval, rating))}`);
  };

  const remindAt = (when: Date) => {
    const id = card.id;
    const n = i + 1;
    save(async () => {
      const r = await remindCard(id, when.toISOString());
      return "error" in r ? { error: `Card #${n}'s reminder wasn't saved: ${r.error}` } : r;
    });
    done(`Reminder ${formatUntil(when.toISOString())}`);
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
    setTally({ again: 0, good: 0, easy: 0 });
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
      else if (flipped && !e.repeat && ["1", "2", "3"].includes(e.key)) rate((["again", "good", "easy"] as const)[Number(e.key) - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const navButton = "btn btn-secondary min-h-13 w-13 shrink-0 px-0";
  const position = finished ? cards.length : i + 1;
  const rated = tally.again + tally.good + tally.easy;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Progress */}
      <div className="mt-3 mb-3 flex shrink-0 items-center gap-3 sm:mt-4">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink/8 ring-1 ring-line ring-inset">
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{ width: `${(position / cards.length) * 100}%`, background: accent }}
          />
        </div>
        <span className="chip bg-surface text-ink tabular-nums ring-1 ring-line">
          {position} / {cards.length}
        </span>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* "Back in 10 min" etc.: floats over the card, so nothing jumps */}
        {note && (
          <div className="pointer-events-none absolute inset-x-0 -top-1 z-10 flex justify-center">
            <span role="status" className="chip h-8 bg-ink px-3.5 text-[13px] text-canvas shadow-lg">
              {note.ok ? <CheckIcon className="text-emerald-400" /> : <AlertIcon className="text-rose-400" />} {note.text}
            </span>
          </div>
        )}

        {finished ? (
          <div className="card flex min-h-0 flex-1 flex-col items-center justify-center gap-1 overflow-hidden px-6 text-center">
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-linear-to-br from-emerald-400 to-emerald-600 text-3xl text-white shadow-[0_10px_24px_-8px_rgb(5_150_105/0.6)] [@media(max-height:560px)]:hidden">
              <CheckIcon />
            </span>
            <p className="mt-3 text-xl font-bold">Deck complete</p>
            <p className="max-w-sm text-muted">
              You went through all {cards.length} card{cards.length === 1 ? "" : "s"}. Due cards will pop up when it&apos;s time.
            </p>
            {rated > 0 && (
              <div className="mt-4 grid w-full max-w-sm grid-cols-3 gap-2">
                {(
                  [
                    ["again", "Again", "text-rose-600 dark:text-rose-300"],
                    ["good", "Good", "text-brand-600 dark:text-brand-300"],
                    ["easy", "Easy", "text-emerald-600 dark:text-emerald-300"],
                  ] as const
                ).map(([key, label, color]) => (
                  <div key={key} className="rounded-xl bg-surface-2 px-2 py-2.5 ring-1 ring-line">
                    <p className={`text-2xl leading-none font-bold tabular-nums ${color}`}>{tally[key]}</p>
                    <p className="mt-1 text-xs font-semibold text-muted">{label}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <FlipCard
            cardKey={i}
            prompt={card.prompt}
            answer={card.answer}
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
            accent={accent}
            corner={`#${i + 1}`}
          />
        )}
      </div>

      {/* One row of controls: move / show answer, or (answer showing) how well did you know it? */}
      <div className="mt-3 shrink-0">
        {finished ? (
          <div className="flex gap-2">
            <Link href="/cards" className="btn btn-secondary min-h-13 flex-1">
              All decks
            </Link>
            <button className="btn btn-primary min-h-13 flex-1" onClick={restart}>
              Study again
            </button>
          </div>
        ) : flipped ? (
          <RatingBar
            interval={interval}
            onRate={rate}
            onRemindIn={(minutes) => remindAt(new Date(Date.now() + minutes * 60_000))}
            onRemind={() => setRemind(true)}
          />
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
        {!finished && (
          <p className="mt-2.5 hidden h-4 items-center justify-center gap-1.5 text-xs text-muted sm:flex">
            {flipped ? (
              <>
                <Kbd>1</Kbd> <Kbd>2</Kbd> <Kbd>3</Kbd> to rate · <Kbd>Space</Kbd> to flip back
              </>
            ) : (
              <>
                <Kbd>Space</Kbd> to flip · <Kbd>←</Kbd> <Kbd>→</Kbd> to move
              </>
            )}
          </p>
        )}
      </div>
      {remind && <RemindDialog onPick={remindAt} onClose={() => setRemind(false)} />}
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-surface px-1.5 font-sans text-[11px] font-semibold text-ink ring-1 ring-line shadow-[0_1px_0_var(--line)]">
      {children}
    </kbd>
  );
}
