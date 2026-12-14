"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { deleteDeck, exportDeck } from "@/app/actions";
import ExportDialog from "./ExportDialog";
import { CopyIcon, MoreIcon, PencilIcon, TrashIcon } from "./icons";

// "⋯" menu on a deck: Edit / Export / Delete.
export default function DeckMenu({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false); // open upwards when near the bottom of the screen
  const [pending, start] = useTransition();
  const [json, setJson] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const toggle = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    setUp(!!rect && rect.bottom + 180 > window.innerHeight);
    setOpen((o) => !o);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (pending) return <span className="flex h-11 items-center px-2 text-sm text-neutral-400">Deleting…</span>;

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        className="btn-icon"
        aria-label="More options"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        <MoreIcon />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div
            role="menu"
            className={`absolute right-0 z-20 w-48 ${up ? "bottom-full mb-1" : "top-full mt-1"} overflow-hidden rounded-2xl bg-white py-1.5 shadow-xl ring-1 ring-black/5 dark:bg-neutral-800 dark:ring-white/10`}
          >
            <Link role="menuitem" href={`/deck/${id}/edit`} className="menu-item">
              <PencilIcon className="text-neutral-400" /> Edit deck
            </Link>
            <button
              role="menuitem"
              className="menu-item"
              disabled={exporting}
              onClick={async () => {
                setExporting(true);
                const text = await exportDeck(id).catch(() => null);
                setExporting(false);
                setOpen(false);
                if (text) setJson(text);
                else alert("Couldn't export this deck. Try again.");
              }}
            >
              <CopyIcon className="text-neutral-400" /> {exporting ? "Exporting…" : "Export JSON"}
            </button>
            <button
              role="menuitem"
              className="menu-item text-red-600 dark:text-red-400"
              onClick={() => {
                setOpen(false);
                if (confirm(`Delete "${title}" and all its cards? This can't be undone.`)) {
                  start(() => deleteDeck(id));
                }
              }}
            >
              <TrashIcon /> Delete deck
            </button>
          </div>
        </>
      )}
      {json && <ExportDialog title={title} text={json} onClose={() => setJson(null)} />}
    </div>
  );
}
