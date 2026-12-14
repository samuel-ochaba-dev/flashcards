"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "./icons";

export default function Pager({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-2">
      <button className="btn-icon h-10 w-10" aria-label="Previous page" disabled={page === 0} onClick={() => onChange(page - 1)}>
        <ArrowLeftIcon />
      </button>
      <span className="min-w-12 text-center text-sm text-neutral-500 tabular-nums">
        {page + 1} / {pages}
      </span>
      <button
        className="btn-icon h-10 w-10"
        aria-label="Next page"
        disabled={page >= pages - 1}
        onClick={() => onChange(page + 1)}
      >
        <ArrowRightIcon />
      </button>
    </div>
  );
}
