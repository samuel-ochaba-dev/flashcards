"use client";

import { useState } from "react";
import Link from "next/link";
import { accentFor, initialOf } from "@/lib/accent";
import { usePageSize } from "@/lib/usePageSize";
import AddCardButton from "./AddCardButton";
import DeckMenu from "./DeckMenu";
import Pager from "./Pager";

export type DeckRow = { id: string; title: string; description: string | null; count: number; due: number; learned: number };

const ROW = 108; // px per deck tile, including the gap below it
const MIN_COLUMN = 340; // two columns once there's room

// Deck tiles: as many as fit the screen (one column on phones, two on wider screens), with pages for the rest.
export default function DeckList({ decks }: { decks: DeckRow[] }) {
  const [ref, size, columns] = usePageSize(ROW, MIN_COLUMN);
  const [page, setPage] = useState(0);
  const pages = size ? Math.ceil(decks.length / size) : 1;
  const current = Math.min(page, pages - 1);
  const shown = size ? decks.slice(current * size, current * size + size) : [];

  return (
    <>
      <div ref={ref} className="min-h-0 flex-1">
        <ul key={current} className="stagger grid gap-x-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {shown.map((d, i) => (
            <li key={d.id} style={{ height: ROW, ["--i" as string]: i }} className="pb-3">
              <DeckTile deck={d} />
            </li>
          ))}
        </ul>
      </div>
      <Pager page={current} pages={pages} onChange={setPage} />
    </>
  );
}

function DeckTile({ deck: d }: { deck: DeckRow }) {
  const accent = accentFor(d.id);
  const pct = d.count ? Math.round((d.learned / d.count) * 100) : 0;

  return (
    <div className="card group relative flex h-full transition-[transform,background-color] duration-200 ease-out hover:bg-surface-2/40 has-[a:active]:scale-[0.99]">
      {/* Tap the deck to study it */}
      <Link href={`/deck/${d.id}`} className="flex min-w-0 flex-1 items-center gap-4 rounded-[20px] py-3 pr-1 pl-4">
        {/* The deck's initial on a soft wash of its colour */}
        <span
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl font-display text-[21px] font-medium"
          style={{ color: accent, background: `color-mix(in oklab, ${accent} 11%, var(--surface))`, boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${accent} 20%, transparent)` }}
          aria-hidden
        >
          {initialOf(d.title)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[15.5px] leading-snug font-medium tracking-[-0.01em]">{d.title}</span>
          <span className="truncate text-[13px] leading-snug text-muted">{d.description || `${d.count} card${d.count === 1 ? "" : "s"}`}</span>
          <span className="mt-2 flex items-center gap-3 text-[12px] text-muted tabular-nums">
            {d.description && (
              <span>
                {d.count} card{d.count === 1 ? "" : "s"}
              </span>
            )}
            {d.due > 0 && (
              <span className="flex items-center gap-1.5 font-medium text-ember">
                <span className="h-1.5 w-1.5 rounded-full bg-ember" /> {d.due} due
              </span>
            )}
            {d.count > 0 && (
              <span className="ml-auto flex items-center gap-2" title={`${pct}% learned`}>
                <span className="h-[3px] w-12 overflow-hidden rounded-full bg-ink/[0.08]">
                  <span className="block h-full origin-left rounded-full" style={{ transform: `scaleX(${pct / 100})`, background: accent }} />
                </span>
                {pct}%
              </span>
            )}
          </span>
        </span>
      </Link>
      <div className="flex shrink-0 flex-col items-center justify-center gap-0.5 py-1.5 pr-1.5">
        <DeckMenu id={d.id} title={d.title} />
        <AddCardButton deckId={d.id} deckTitle={d.title} />
      </div>
    </div>
  );
}
