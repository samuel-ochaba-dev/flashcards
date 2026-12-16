"use client";

import FitText from "./FitText";
import { RotateIcon } from "./icons";

// The study card: question on the front, answer on the back, a thin deck-colored strip on top. Tap to flip.
export default function FlipCard({
  cardKey,
  prompt,
  answer,
  flipped,
  onFlip,
  accent,
  corner,
}: {
  cardKey: string | number;
  prompt: string;
  answer: string;
  flipped: boolean;
  onFlip: () => void;
  accent: string;
  corner?: string; // small text in the top-right, e.g. "Card 3"
}) {
  const face =
    "flip-face card relative flex h-full min-h-0 flex-col overflow-hidden rounded-3xl px-5 pt-5 pb-3 text-center sm:px-8 sm:pt-6 sm:pb-4";
  const strip = <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: accent }} />;
  const top = (label: React.ReactNode) => (
    <div className="flex shrink-0 items-center justify-between gap-2">
      {label}
      {corner && <span className="text-xs font-semibold text-muted tabular-nums">{corner}</span>}
    </div>
  );
  const hint = (text: string) => (
    <p className="mt-1 flex shrink-0 items-center justify-center gap-1.5 text-xs font-medium text-muted/80 [@media(max-height:600px)]:hidden">
      <RotateIcon className="text-[0.9em]" /> {text}
    </p>
  );

  return (
    <div className="min-h-0 flex-1 cursor-pointer select-none" onClick={onFlip} role="button" aria-label={flipped ? "Show question" : "Show answer"}>
      {/* key: a new card mounts fresh, so it starts on its front (no flip back) and slides in */}
      <div key={cardKey} className="flip card-enter h-full">
        <div className={`flip-inner h-full ${flipped ? "flipped" : ""}`}>
          <div className={face}>
            {strip}
            {top(<span className="chip bg-surface-2 tracking-wide text-muted uppercase ring-1 ring-line">Question</span>)}
            <FitText text={prompt} className="font-semibold" />
            {hint("Tap to reveal the answer")}
          </div>
          <div className={`${face} flip-back bg-linear-to-b from-brand-50/70 via-surface to-surface dark:from-brand-500/10`}>
            {strip}
            {top(
              <span className="chip bg-brand-50 tracking-wide text-brand-700 uppercase ring-1 ring-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/20">
                Answer
              </span>,
            )}
            <FitText text={answer} className="font-bold" />
            {hint("Tap to see the question")}
          </div>
        </div>
      </div>
    </div>
  );
}
