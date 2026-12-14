"use client";

import { useEffect, useState } from "react";
import { REVIEW_EVENT, formatUntil } from "@/lib/schedule";

type Props = { name: string; due: number; learned: number; total: number; nextDueAt: string | null };

// Dashboard hero: where you stand today, and one button to review what's due.
export default function TodayPanel({ name, due, learned, total, nextDueAt }: Props) {
  // Time-based text is filled in on the device (the server doesn't know your time zone).
  const [greeting, setGreeting] = useState("Welcome back");
  const [next, setNext] = useState<string | null>(null);
  useEffect(() => {
    const h = new Date().getHours();
    setGreeting(h < 5 ? "Good evening" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
    setNext(nextDueAt ? formatUntil(nextDueAt) : null);
  }, [nextDueAt]);

  const pct = total ? Math.round((learned / total) * 100) : 0;
  const headline =
    due > 0
      ? `${due} card${due === 1 ? "" : "s"} ready to review`
      : total === 0
        ? "Let's build your first deck"
        : nextDueAt
          ? "You're all caught up"
          : "Ready when you are";
  const sub =
    due > 0
      ? "Reviewing now locks them in for longer."
      : total === 0
        ? "Create a deck, add cards, and reminders take it from there."
        : next
          ? `Next review ${next}.`
          : "Rate cards while studying and they'll come back right on time.";

  return (
    <section className="relative shrink-0 overflow-hidden rounded-2xl bg-linear-to-br from-brand-600 via-brand-600 to-fuchsia-600 p-5 text-white shadow-[0_12px_32px_-12px_rgb(82_70_229/0.55)] sm:p-6">
      {/* soft light blobs for depth */}
      <div aria-hidden className="pointer-events-none absolute -top-20 -right-12 h-56 w-56 rounded-full bg-white/15 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 left-1/4 h-48 w-48 rounded-full bg-fuchsia-300/25 blur-3xl" />

      <div className="relative flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white/75">
            {greeting}, {name}
          </p>
          <h1 className="mt-0.5 text-xl leading-tight font-bold sm:text-2xl">{headline}</h1>
          <p className="mt-1 hidden text-sm text-white/75 sm:block">{sub}</p>
        </div>
        {due > 0 && (
          <button
            className="btn min-h-11 shrink-0 bg-white px-4 text-brand-700 shadow-[0_6px_16px_-6px_rgb(0_0_0/0.35)] hover:bg-brand-50"
            onClick={() => window.dispatchEvent(new Event(REVIEW_EVENT))}
          >
            Review now
          </button>
        )}
      </div>

      <dl className="relative mt-4 grid grid-cols-3 gap-2 sm:gap-3 [@media(max-height:640px)]:hidden">
        <Stat label="Due now" value={String(due)} highlight={due > 0} />
        <Stat label="Learned" value={`${pct}%`} />
        <Stat label="Cards" value={String(total)} />
      </dl>
    </section>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="rounded-xl bg-white/12 px-3 py-2 ring-1 ring-white/15 backdrop-blur-sm">
      <dt className="text-xs font-medium text-white/70">{label}</dt>
      <dd className="flex items-center gap-1.5 text-lg leading-tight font-bold tabular-nums">
        {value}
        {highlight && <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_0_3px_rgb(252_211_77/0.3)]" />}
      </dd>
    </div>
  );
}
