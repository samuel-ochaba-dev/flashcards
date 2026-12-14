"use client";

import { useState } from "react";
import Link from "next/link";
import { usePageSize } from "@/lib/usePageSize";
import AddCardButton from "./AddCardButton";
import DeckMenu from "./DeckMenu";
import Pager from "./Pager";

export type DeckRow = { id: string; title: string; description: string | null; count: number };

const ROW = 92; // px per deck, including the gap below it

// Shows as many decks as fit the screen, with pages for the rest.
export default function DeckList({ decks }: { decks: DeckRow[] }) {
  const [ref, size] = usePageSize(ROW);
  const [page, setPage] = useState(0);
  const pages = size ? Math.ceil(decks.length / size) : 1;
  const current = Math.min(page, pages - 1);
  const shown = size ? decks.slice(current * size, current * size + size) : [];

  return (
    <>
      <div ref={ref} className="min-h-0 flex-1">
        <ul>
          {shown.map((d) => (
            <li key={d.id} style={{ height: ROW }} className="pb-2.5">
              <div className="card flex h-full items-center transition hover:shadow-[0_6px_24px_rgba(0,0,0,0.09)]">
                {/* Tap the deck to study it */}
                <Link href={`/deck/${d.id}`} className="min-w-0 flex-1 self-stretch py-4 pr-1 pl-5">
                  <h2 className="truncate text-lg leading-snug font-semibold">{d.title}</h2>
                  <p className="mt-1 truncate text-sm text-neutral-500 dark:text-neutral-400">
                    <span className="font-medium text-indigo-600 dark:text-indigo-400">
                      {d.count} card{d.count === 1 ? "" : "s"}
                    </span>
                    {d.description && <> · {d.description}</>}
                  </p>
                </Link>
                <div className="flex shrink-0 items-center pr-2">
                  <AddCardButton deckId={d.id} deckTitle={d.title} />
                  <DeckMenu id={d.id} title={d.title} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <Pager page={current} pages={pages} onChange={setPage} />
    </>
  );
}
