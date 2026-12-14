"use client";

import { REVIEW_EVENT } from "@/lib/schedule";
import { LayersIcon } from "./icons";

// Opens the due-card popup straight away.
export default function ReviewNowButton({ count }: { count: number }) {
  return (
    <button className="btn min-h-11 bg-white/15 px-4 text-white ring-1 ring-white/30 hover:bg-white/25" onClick={() => window.dispatchEvent(new Event(REVIEW_EVENT))}>
      <LayersIcon /> Review {count} card{count === 1 ? "" : "s"}
    </button>
  );
}
