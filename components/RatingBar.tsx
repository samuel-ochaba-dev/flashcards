"use client";

import { formatInterval, nextDelayMinutes, type Rating } from "@/lib/schedule";
import { ClockIcon } from "./icons";

// Each rating has its own color, like status labels: red = didn't know it, brand = knew it, green = easy.
const OPTIONS: { rating: Rating; label: string; style: string }[] = [
  {
    rating: "again",
    label: "Again",
    style: "bg-rose-50 text-rose-700 ring-rose-200 hover:bg-rose-100 dark:bg-rose-500/12 dark:text-rose-300 dark:ring-rose-500/25 dark:hover:bg-rose-500/20",
  },
  {
    rating: "good",
    label: "Good",
    style: "bg-brand-50 text-brand-700 ring-brand-200 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/25 dark:hover:bg-brand-500/25",
  },
  {
    rating: "easy",
    label: "Easy",
    style: "bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/12 dark:text-emerald-300 dark:ring-emerald-500/25 dark:hover:bg-emerald-500/20",
  },
];

// "How well did you know it?" — each button shows when the card will come back.
export default function RatingBar({
  interval,
  busy,
  onRate,
  onRemind,
}: {
  interval: number;
  busy?: boolean;
  onRate: (rating: Rating) => void;
  onRemind: () => void;
}) {
  return (
    <div className="flex items-stretch gap-2">
      {OPTIONS.map((o, n) => (
        <button
          key={o.rating}
          className={`btn min-h-13 flex-1 flex-col gap-0 px-2 py-1 ring-1 ${o.style}`}
          disabled={busy}
          title={`Key ${n + 1}`}
          onClick={(e) => {
            e.currentTarget.blur();
            onRate(o.rating);
          }}
        >
          <span className="font-bold">{o.label}</span>
          <span className="text-xs font-medium opacity-70">{formatInterval(nextDelayMinutes(interval, o.rating))}</span>
        </button>
      ))}
      <button className="btn btn-secondary min-h-13 px-3.5" aria-label="Remind me at a time I choose" title="Remind me…" disabled={busy} onClick={onRemind}>
        <ClockIcon />
      </button>
    </div>
  );
}
