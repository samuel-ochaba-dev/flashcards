"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { deleteDeck, exportDeck } from "@/app/actions";
import { useConfirm } from "./Confirm";
import ExportDialog from "./ExportDialog";
import { CodeIcon, MoreIcon, PencilIcon, TrashIcon } from "./icons";

// "⋯" menu on a deck: Edit / Export / Delete.
export default function DeckMenu({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false); // open upwards when near the bottom of the screen
  const [pending, start] = useTransition();
  const [json, setJson] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const confirm = useConfirm();

  const toggle = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    setUp(!!rect && rect.bottom + 200 > window.innerHeight);
    setOpen((o) => !o);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (pending) return <span className="flex h-11 items-center px-2 text-sm text-muted">Deleting…</span>;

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
            className={`menu absolute right-0 z-20 w-52 ${up ? "bottom-full mb-1" : "top-full mt-1"}`}
          >
            <Link role="menuitem" href={`/deck/${id}/edit`} className="menu-item">
              <PencilIcon className="text-muted" /> Edit deck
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
                else confirm({ title: "Couldn't export this deck", message: "Check your connection and try again.", confirmLabel: "OK", cancelLabel: null });
              }}
            >
              <CodeIcon className="text-muted" /> {exporting ? "Exporting…" : "Export JSON"}
            </button>
            <div className="mx-3 my-1.5 h-px bg-line" />
            <button
              role="menuitem"
              className="menu-item text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
              onClick={async () => {
                setOpen(false);
                const ok = await confirm({
                  title: `Delete “${title}”?`,
                  message: "The deck and all its cards will be gone for good. This can't be undone.",
                  confirmLabel: "Delete deck",
                  danger: true,
                });
                if (ok) start(() => deleteDeck(id));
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
