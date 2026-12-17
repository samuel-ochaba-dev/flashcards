"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Card, Deck } from "@/lib/types";
import { reviewCard } from "@/app/reminder-actions";
import { accentFor } from "@/lib/accent";
import { RATINGS, formatInterval, nextDelayMinutes, nextInterval, type Rating } from "@/lib/schedule";
import { useSaveQueue } from "@/lib/useSaveQueue";
import AddCardButton from "./AddCardButton";
import CardStack from "./CardStack";
import FlipCard from "./FlipCard";
import PageHeader from "./PageHeader";
import RatingBar from "./RatingBar";
import { AlertIcon, ArrowLeftIcon, ArrowRightIcon, CheckIcon, PencilIcon } from "./icons";

export default function Study({ deck, cards }: { deck: Deck; cards: Card[] }) {
  const accent = accentFor(deck.id);
  return (
    <div className="page-in mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col">
      <PageHeader
        back="/"
        eyebrow={
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: accent }} aria-hidden />
            {cards.length} card{cards.length === 1 ? "" : "s"}
          </span>
        }
        title={deck.title}
        subtitle={deck.description}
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
        <div className="mt-5 flex min-h-0 flex-1 flex-col items-center justify-center gap-1 rounded-[24px] border border-dashed border-line-strong px-6 text-center">
          <CardStack className="mb-5 [@media(max-height:560px)]:hidden" />
          <p className="font-display text-[26px] leading-tight tracking-[-0.015em]">An empty deck</p>
          <p className="mb-4 max-w-xs text-[13.5px] text-muted">A question on the front, the answer on the back. Add a few to begin.</p>
          <AddCardButton deckId={deck.id} deckTitle={deck.title} variant="primary" />
        </div>
      ) : (
        <Flashcards cards={cards} accent={accent} />
      )}
    </div>
  );
}

type Tally = Record<"again" | "good" | "easy", number>;
const bucket = (rating: Rating): keyof Tally => (rating === "good" || rating === "easy" ? rating : "again");

function Flashcards({ cards, accent }: { cards: Card[]; accent: string }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [finished, setFinished] = useState(false);
  const [intervals, setIntervals] = useState<Record<string, number>>({}); // updated after rating
  const [tally, setTally] = useState<Tally>({ again: 0, good: 0, easy: 0 });
  const [note, setNote] = useState<{ text: string; ok: boolean; id: number } | null>(null);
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
    setNote({ text, ok, id: Date.now() }); // id: a new note replays its entrance
    noteTimer.current = setTimeout(() => setNote(null), ok ? 1800 : 5000);
  };
  useEffect(() => () => clearTimeout(noteTimer.current), []);

  // Saves happen in the background: the next card shows at once. If a save fails, say which card.
  const save = useSaveQueue((message) => flash(message, false));

  // After rating: show when it comes back, then move on straight away.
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
    setTally((t) => ({ ...t, [bucket(rating)]: t[bucket(rating)] + 1 }));
    save(async () => {
      const r = await reviewCard(id, rating);
      return "error" in r ? { error: `Card #${n} wasn't saved: ${r.error}` } : r;
    });
    done(`Back in ${formatInterval(nextDelayMinutes(interval, rating))}`);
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
      else if (flipped && !e.repeat && /^[1-9]$/.test(e.key) && RATINGS[Number(e.key) - 1]) rate(RATINGS[Number(e.key) - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const navButton = "btn-round h-13 w-13 text-[18px]";
  const position = finished ? cards.length : i + 1;
  const rated = tally.again + tally.good + tally.easy;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Progress: a hairline that fills (transform only) */}
      <div className="mt-4 mb-4 flex shrink-0 items-center gap-3 sm:mt-5">
        <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-ink/[0.08]">
          <div
            className="h-full origin-left rounded-full bg-ink transition-transform duration-500 ease-[var(--ease-out-soft)]"
            style={{ transform: `scaleX(${position / cards.length})` }}
          />
        </div>
        <span className="text-[12.5px] text-muted tabular-nums">
          <span className="font-medium text-ink">{position}</span> / {cards.length}
        </span>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* "Back in 10m" etc.: floats over the card, so nothing jumps */}
        {note && (
          <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center">
            <span
              key={note.id}
              role="status"
              className="toast-in inline-flex h-9 items-center gap-2 rounded-full bg-ink px-4 text-[13px] font-medium text-on-ink shadow-[var(--shadow-pop)]"
            >
              {note.ok ? <CheckIcon className="text-[#7cc49a]" /> : <AlertIcon className="text-[#f0786e]" />} {note.text}
            </span>
          </div>
        )}

        {finished ? (
          <div className="card-raised page-in flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden px-6 text-center">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-easy-soft text-2xl text-easy [@media(max-height:560px)]:hidden">
              <CheckIcon />
            </span>
            <p className="mt-5 font-display text-[34px] leading-tight tracking-[-0.02em] sm:text-[42px]">Deck complete.</p>
            <p className="mt-1 max-w-sm text-[14px] text-muted">
              All {cards.length} card{cards.length === 1 ? "" : "s"} done. Each one comes back when it&apos;s due.
            </p>
            {rated > 0 && (
              <dl className="mt-7 grid w-full max-w-sm grid-cols-3 divide-x divide-line border-y border-line">
                {(
                  [
                    ["again", "Again", "text-again"],
                    ["good", "Good", "text-ink"],
                    ["easy", "Easy", "text-easy"],
                  ] as const
                ).map(([key, label, color]) => (
                  <div key={key} className="py-3.5">
                    <dd className={`font-display text-[30px] leading-none tabular-nums ${color}`}>{tally[key]}</dd>
                    <dt className="mt-1.5 text-[12px] text-muted">{label}</dt>
                  </div>
                ))}
              </dl>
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
            corner={`No. ${i + 1}`}
          />
        )}
      </div>

      {/* One row of controls: move / show answer, or (answer showing) how well did you know it? */}
      {/* relative: painted above the card's shadow (the transformed card paints in a later layer) */}
      <div className="relative mt-4 shrink-0">
        {finished ? (
          <div className="flex gap-2">
            <Link href="/" className="btn btn-secondary min-h-13 flex-1 rounded-full">
              All decks
            </Link>
            <button className="btn btn-primary min-h-13 flex-1 rounded-full" onClick={restart}>
              Study again
            </button>
          </div>
        ) : flipped ? (
          <RatingBar interval={interval} onRate={rate} />
        ) : (
          <div className="flex items-center gap-2.5">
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
            <button className="btn btn-primary min-h-13 flex-1 rounded-full" onClick={() => setFlipped(true)}>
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
          <p className="mt-3 hidden h-5 items-center justify-center gap-1.5 text-[12px] text-faint sm:flex">
            {flipped ? (
              <>
                <kbd className="keycap">1</kbd>–<kbd className="keycap">{RATINGS.length}</kbd> to rate <span className="mx-1.5">·</span>
                <kbd className="keycap">Space</kbd> to flip back
              </>
            ) : (
              <>
                <kbd className="keycap">Space</kbd> to flip <span className="mx-1.5">·</span>
                <kbd className="keycap">←</kbd> <kbd className="keycap">→</kbd> to move
              </>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
