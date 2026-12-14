"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Card, Deck } from "@/lib/types";
import AddCardButton from "./AddCardButton";
import BackLink from "./BackLink";
import { ArrowLeftIcon, ArrowRightIcon, PencilIcon } from "./icons";

export default function Study({ deck, cards }: { deck: Deck; cards: Card[] }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <nav className="flex shrink-0 items-center justify-between">
        <BackLink label="Decks" />
        <div className="-mr-2 flex items-center">
          <AddCardButton deckId={deck.id} deckTitle={deck.title} />
          <Link href={`/deck/${deck.id}/edit`} className="btn-icon" aria-label="Edit deck" title="Edit deck">
            <PencilIcon />
          </Link>
        </div>
      </nav>

      <header className="mt-1 mb-5 shrink-0 text-center break-words">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{deck.title}</h1>
        {deck.description && <p className="mt-1 text-neutral-500 dark:text-neutral-400">{deck.description}</p>}
      </header>

      {cards.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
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
  const i = Math.min(index, cards.length - 1);

  const go = useCallback(
    (dir: number) => {
      setIndex((x) => Math.min(cards.length - 1, Math.max(0, x + dir)));
      setFlipped(false);
    },
    [cards.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Leave typing (e.g. in the add-card popup) alone.
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, dialog") || document.querySelector("dialog[open]")) return;
      if (e.key === " ") {
        e.preventDefault();
        if (!e.repeat) setFlipped((f) => !f);
      } else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const card = cards[i];
  const face = "flip-face card flex h-full min-h-0 flex-col px-5 pt-4 pb-5 text-center sm:px-8 sm:pt-5 sm:pb-7";
  const sideLabel = "shrink-0 text-xs font-semibold tracking-widest uppercase";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-4 h-1 shrink-0 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
        <div
          className="h-full rounded-full bg-indigo-500 transition-[width] duration-300"
          style={{ width: `${((i + 1) / cards.length) * 100}%` }}
        />
      </div>

      {/* The card takes all the space that's left. */}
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

      <div className="mt-4 flex shrink-0 items-center justify-between gap-4">
        <button
          className="btn-icon h-14 w-14 bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
          aria-label="Previous card"
          disabled={i === 0}
          onClick={(e) => {
            e.currentTarget.blur();
            go(-1);
          }}
        >
          <ArrowLeftIcon />
        </button>
        <div className="text-center">
          <p className="text-sm font-medium tabular-nums">
            Card {i + 1} of {cards.length}
          </p>
          <p className="mt-0.5 text-xs text-neutral-400">
            Tap to flip<span className="hidden sm:inline"> · Space, ← →</span>
          </p>
        </div>
        <button
          className="btn-icon h-14 w-14 bg-indigo-600 text-white hover:bg-indigo-700 hover:text-white dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-400"
          aria-label="Next card"
          disabled={i === cards.length - 1}
          onClick={(e) => {
            e.currentTarget.blur();
            go(1);
          }}
        >
          <ArrowRightIcon />
        </button>
      </div>
    </div>
  );
}

// Text that picks the biggest font size (between min and max px) at which it fits its box.
function FitText({ text, className = "", min = 9, max = 30 }: { text: string; className?: string; min?: number; max?: number }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const p = textRef.current;
    if (!box || !p) return;
    const fit = () => {
      let lo = min;
      let hi = max;
      let best = min;
      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        p.style.fontSize = `${mid}px`;
        if (p.scrollHeight <= box.clientHeight && p.scrollWidth <= box.clientWidth) {
          best = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      p.style.fontSize = `${best}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [text, min, max]);

  return (
    <div ref={boxRef} className="flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden pt-2">
      <p ref={textRef} className={`leading-snug whitespace-pre-line [overflow-wrap:anywhere] ${className}`}>
        {text}
      </p>
    </div>
  );
}
