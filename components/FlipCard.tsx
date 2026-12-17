"use client";

import FitText from "./FitText";
import { RotateIcon } from "./icons";

// The study card, like a paper index card: question on the front; on the back, the answer
// with the question kept small above it. Tap to flip.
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
  corner?: string; // small text in the top-right, e.g. "No. 3"
}) {
  const face = "flip-face card-raised relative flex h-full min-h-0 flex-col overflow-hidden rounded-[28px] px-6 pt-5 pb-4 sm:px-10 sm:pt-7 sm:pb-5";
  const top = (label: string) => (
    <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line pb-3.5">
      <span className="eyebrow flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} aria-hidden />
        {label}
      </span>
      {corner && <span className="font-display text-[13px] text-muted italic tabular-nums">{corner}</span>}
    </div>
  );
  const hint = (text: string) => (
    <p className="mt-2 flex shrink-0 items-center justify-center gap-1.5 text-[12px] text-faint [@media(max-height:600px)]:hidden">
      <RotateIcon className="text-[0.95em]" /> {text}
    </p>
  );

  return (
    <div className="min-h-0 flex-1 cursor-pointer select-none" onClick={onFlip} role="button" aria-label={flipped ? "Show question" : "Show answer"}>
      {/* key: a new card mounts fresh, so it starts on its front (no flip back) and slides in */}
      <div key={cardKey} className="flip card-enter h-full">
        <div className={`flip-inner h-full ${flipped ? "flipped" : ""}`}>
          <div className={face}>
            {top("Question")}
            <FitText text={prompt} max={42} className="font-display font-normal tracking-[-0.015em]" />
            {hint("Tap to reveal the answer")}
          </div>
          <div className={`${face} flip-back`}>
            {top("Answer")}
            <p className="mt-3.5 line-clamp-2 shrink-0 font-display text-[15px] leading-snug text-muted italic">{prompt}</p>
            <FitText text={answer} max={42} className="font-display font-medium tracking-[-0.015em]" />
            {hint("Tap to see the question")}
          </div>
        </div>
      </div>
    </div>
  );
}
