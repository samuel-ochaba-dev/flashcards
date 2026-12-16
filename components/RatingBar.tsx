"use client";

import { QUICK_REMINDERS, formatInterval, nextDelayMinutes, type Rating } from "@/lib/schedule";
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
// Below: one-tap "remind me in 30m / 1h / 4h / 12h", and the clock for any other time.
export default function RatingBar({
  interval,
  onRate,
  onRemindIn,
  onRemind,
}: {
  interval: number;
  onRate: (rating: Rating) => void;
  onRemindIn: (minutes: number) => void;
  onRemind: () => void;
}) {
  return (
    <div>
      <div className="flex items-stretch gap-2">
        {OPTIONS.map((o, n) => (
          <button
            key={o.rating}
            className={`btn min-h-13 flex-1 flex-col gap-0 px-2 py-1 ring-1 ${o.style}`}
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
      </div>
      <div role="group" aria-label="Remind me in" className="mt-2 flex items-center gap-1.5">
        <span className="hidden shrink-0 pr-1 text-xs font-semibold text-muted sm:inline" aria-hidden>
          Remind in
        </span>
        {QUICK_REMINDERS.map((minutes) => (
          <button
            key={minutes}
            className="btn btn-secondary min-h-10 flex-1 px-1 text-sm tabular-nums"
            aria-label={`Remind me in ${spelled(minutes)}`}
            onClick={(e) => {
              e.currentTarget.blur();
              onRemindIn(minutes);
            }}
          >
            {formatInterval(minutes)}
          </button>
        ))}
        <button className="btn btn-secondary min-h-10 shrink-0 px-3" aria-label="Remind me at a time I choose" title="Pick a time…" onClick={onRemind}>
          <ClockIcon />
        </button>
      </div>
    </div>
  );
}

// 30 → "30 minutes", 60 → "1 hour", 240 → "4 hours"
function spelled(minutes: number) {
  if (minutes < 60) return `${minutes} minutes`;
  const h = minutes / 60;
  return `${h} hour${h === 1 ? "" : "s"}`;
}
