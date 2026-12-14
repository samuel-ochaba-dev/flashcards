"use client";

import { useState } from "react";
import Link from "next/link";
import { accentFor, initialOf } from "@/lib/accent";
import { usePageSize } from "@/lib/usePageSize";
import AddCardButton from "./AddCardButton";
import DeckMenu from "./DeckMenu";
import Pager from "./Pager";

export type DeckRow = { id: string; title: string; description: string | null; count: number; due: number; learned: number };

const ROW = 124; // px per deck tile, including the gap below it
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
        <ul className="grid gap-x-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {shown.map((d) => (
            <li key={d.id} style={{ height: ROW }} className="pb-3">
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
    <div className="card card-hover relative flex h-full overflow-hidden">
      {/* Tap the deck to study it */}
      <Link href={`/deck/${d.id}`} className="flex min-w-0 flex-1 gap-3.5 py-3.5 pr-1 pl-4 outline-none focus-visible:bg-brand-50/60 dark:focus-visible:bg-brand-950/40">
        <span
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-lg font-bold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]"
          style={{ background: `linear-gradient(140deg, ${accent}, color-mix(in srgb, ${accent} 70%, #000))` }}
          aria-hidden
        >
          {initialOf(d.title)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate leading-snug font-semibold">{d.title}</span>
          {d.description && <span className="truncate text-sm text-muted">{d.description}</span>}
          <span className="mt-auto flex items-center gap-2 pt-2">
            <span className="chip bg-surface-2 text-muted ring-1 ring-line">
              {d.count} card{d.count === 1 ? "" : "s"}
            </span>
            {d.due > 0 && (
              <span className="chip bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300">{d.due} due</span>
            )}
            {d.count > 0 && (
              <span className="flex min-w-0 flex-1 items-center gap-2" title={`${pct}% learned`}>
                <span className="h-1.5 min-w-6 flex-1 overflow-hidden rounded-full bg-ink/8">
                  <span className="block h-full rounded-full" style={{ width: `${pct}%`, background: accent }} />
                </span>
                <span className="text-xs font-semibold text-muted tabular-nums">{pct}%</span>
              </span>
            )}
          </span>
        </span>
      </Link>
      <div className="flex shrink-0 flex-col items-center justify-start py-1.5 pr-1.5">
        <DeckMenu id={d.id} title={d.title} />
        <AddCardButton deckId={d.id} deckTitle={d.title} />
      </div>
    </div>
  );
}
