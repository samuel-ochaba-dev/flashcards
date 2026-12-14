"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "./icons";

// Page switcher: a small pill with ‹ 2 / 5 ›.
export default function Pager({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  const button = "btn-icon h-9 w-9 rounded-full";
  return (
    <div className="flex shrink-0 justify-center">
      <div className="inline-flex items-center gap-0.5 rounded-full bg-surface p-1 ring-1 ring-line shadow-[var(--shadow-card)]">
        <button className={button} aria-label="Previous page" disabled={page === 0} onClick={() => onChange(page - 1)}>
          <ArrowLeftIcon />
        </button>
        <span className="min-w-14 text-center text-sm font-semibold tabular-nums">
          {page + 1} <span className="font-normal text-muted">/ {pages}</span>
        </span>
        <button className={button} aria-label="Next page" disabled={page >= pages - 1} onClick={() => onChange(page + 1)}>
          <ArrowRightIcon />
        </button>
      </div>
    </div>
  );
}
