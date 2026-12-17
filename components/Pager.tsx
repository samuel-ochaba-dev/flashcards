"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "./icons";

// Page switcher: ‹ 2 of 5 ›, quiet and centred.
export default function Pager({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <div className="flex shrink-0 items-center justify-center gap-3 pt-1">
      <button className="btn-round h-9 w-9 text-[15px]" aria-label="Previous page" disabled={page === 0} onClick={() => onChange(page - 1)}>
        <ArrowLeftIcon />
      </button>
      <span className="min-w-16 text-center text-[13px] text-muted tabular-nums">
        <span className="font-medium text-ink">{page + 1}</span> of {pages}
      </span>
      <button className="btn-round h-9 w-9 text-[15px]" aria-label="Next page" disabled={page >= pages - 1} onClick={() => onChange(page + 1)}>
        <ArrowRightIcon />
      </button>
    </div>
  );
}
