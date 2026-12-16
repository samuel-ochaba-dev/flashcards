"use client";

import { LATER, RATINGS, formatInterval, nextDelayMinutes, type Rating } from "@/lib/schedule";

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

const key = (rating: Rating) => RATINGS.indexOf(rating) + 1;

// "How well did you know it?" — each button shows when the card will come back.
// Below: "Again, but later" — the same, after 30m / 1h / 4h / 6h / 12h instead of 10 minutes.
export default function RatingBar({ interval, onRate }: { interval: number; onRate: (rating: Rating) => void }) {
  const pick = (e: React.MouseEvent<HTMLButtonElement>, rating: Rating) => {
    e.currentTarget.blur();
    onRate(rating);
  };
  return (
    <div>
      <div className="flex items-stretch gap-2">
        {OPTIONS.map((o) => (
          <button key={o.rating} className={`btn min-h-13 flex-1 flex-col gap-0 px-2 py-1 ring-1 ${o.style}`} title={`Key ${key(o.rating)}`} onClick={(e) => pick(e, o.rating)}>
            <span className="font-bold">{o.label}</span>
            <span className="text-xs font-medium opacity-70">{formatInterval(nextDelayMinutes(interval, o.rating))}</span>
          </button>
        ))}
      </div>
      <div role="group" aria-label="Again, but later" className="mt-2 flex items-center gap-1.5">
        {(Object.keys(LATER) as (keyof typeof LATER)[]).map((rating) => (
          <button
            key={rating}
            className="btn min-h-10 flex-1 bg-rose-50/60 px-1 text-sm text-rose-700 tabular-nums ring-1 ring-rose-200/70 hover:bg-rose-100 dark:bg-rose-500/8 dark:text-rose-300 dark:ring-rose-500/20 dark:hover:bg-rose-500/15"
            title={`Key ${key(rating)}`}
            aria-label={`Again in ${spelled(LATER[rating])}`}
            onClick={(e) => pick(e, rating)}
          >
            {formatInterval(LATER[rating])}
          </button>
        ))}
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
