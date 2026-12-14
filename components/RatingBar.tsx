"use client";

import { formatInterval, nextDelayMinutes, type Rating } from "@/lib/schedule";
import { ClockIcon } from "./icons";

const OPTIONS: { rating: Rating; label: string; color: string }[] = [
  { rating: "again", label: "Again", color: "text-red-600 dark:text-red-400" },
  { rating: "good", label: "Good", color: "text-neutral-900 dark:text-neutral-100" },
  { rating: "easy", label: "Easy", color: "text-green-600 dark:text-green-400" },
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
          className="btn btn-secondary min-h-13 flex-1 flex-col gap-0 px-2 py-1"
          disabled={busy}
          title={`Key ${n + 1}`}
          onClick={(e) => {
            e.currentTarget.blur();
            onRate(o.rating);
          }}
        >
          <span className={`font-semibold ${o.color}`}>{o.label}</span>
          <span className="text-xs font-normal text-neutral-500">{formatInterval(nextDelayMinutes(interval, o.rating))}</span>
        </button>
      ))}
      <button className="btn btn-secondary min-h-13 px-3.5" aria-label="Remind me at a time I choose" title="Remind me…" disabled={busy} onClick={onRemind}>
        <ClockIcon />
      </button>
    </div>
  );
}
