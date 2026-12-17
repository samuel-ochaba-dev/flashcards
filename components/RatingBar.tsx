"use client";

import { LATER, RATINGS, formatInterval, nextDelayMinutes, type Rating } from "@/lib/schedule";

// The three answers. "Good" is the usual one, so it's the filled button; the others carry a colour dot.
const OPTIONS: { rating: Rating; label: string; dot?: string; primary?: boolean }[] = [
  { rating: "again", label: "Again", dot: "bg-again" },
  { rating: "good", label: "Good", primary: true },
  { rating: "easy", label: "Easy", dot: "bg-easy" },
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
    <div className="page-in">
      <div className="grid grid-cols-3 gap-2.5">
        {OPTIONS.map((o) => (
          <button
            key={o.rating}
            className={`btn relative min-h-[60px] flex-col items-stretch gap-0.5 rounded-2xl px-3 py-2 text-left ${o.primary ? "btn-primary" : "btn-secondary"}`}
            title={`Key ${key(o.rating)}`}
            onClick={(e) => pick(e, o.rating)}
          >
            <span className="flex items-center gap-2 text-[15px] leading-tight font-medium">
              {o.dot && <span className={`h-2 w-2 shrink-0 rounded-full ${o.dot}`} aria-hidden />}
              {o.label}
              <kbd className={`keycap ml-auto hidden sm:inline-flex ${o.primary ? "border-white/25 text-on-ink/60 dark:border-black/20" : ""}`}>{key(o.rating)}</kbd>
            </span>
            <span className={`text-[12.5px] leading-tight tabular-nums ${o.primary ? "text-on-ink/65" : "text-muted"}`}>
              {formatInterval(nextDelayMinutes(interval, o.rating))}
            </span>
          </button>
        ))}
      </div>

      <div
        role="group"
        aria-label="Again, but later"
        className="mt-2.5 flex h-10 items-stretch overflow-hidden rounded-full bg-surface shadow-[0_0_0_1px_var(--line-strong),var(--shadow-xs)]"
      >
        <span className="flex shrink-0 items-center gap-2 border-r border-line pr-3 pl-3.5 text-[12.5px] text-muted sm:pr-3.5 sm:pl-4" aria-hidden>
          <span className="h-1.5 w-1.5 rounded-full bg-again/60" />
          <span className="sm:hidden">Later</span>
          <span className="hidden sm:inline">Again in</span>
        </span>
        {(Object.keys(LATER) as (keyof typeof LATER)[]).map((rating) => (
          <button
            key={rating}
            className="flex-1 cursor-pointer border-r border-line text-[13px] font-medium text-ink-soft tabular-nums transition-colors duration-150 last:border-r-0 hover:bg-again-soft hover:text-again active:bg-again-soft"
            style={{ touchAction: "manipulation" }}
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
