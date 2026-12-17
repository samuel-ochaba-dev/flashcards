"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { REVIEW_EVENT, formatUntil } from "@/lib/schedule";
import { ArrowRightIcon, PlusIcon } from "./icons";

type Props = { name: string; due: number; learned: number; total: number; nextDueAt: string | null };

// Top of home: a greeting, then where you stand today with one clear action.
export default function TodayPanel({ name, due, learned, total, nextDueAt }: Props) {
  // Time-based text is filled in on the device (the server doesn't know your time zone).
  const [greeting, setGreeting] = useState("Welcome back");
  const [date, setDate] = useState("Today");
  const [next, setNext] = useState<string | null>(null);
  useEffect(() => {
    const now = new Date();
    const h = now.getHours();
    setGreeting(h < 5 ? "Good evening" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
    setDate(now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }));
    setNext(nextDueAt ? formatUntil(nextDueAt) : null);
  }, [nextDueAt]);

  const pct = total ? Math.round((learned / total) * 100) : 0;
  const review = () => window.dispatchEvent(new Event(REVIEW_EVENT));

  return (
    <section className="shrink-0">
      <p className="eyebrow">{date}</p>
      <h1 className="mt-1 truncate font-display text-[30px] leading-[1.1] font-normal tracking-[-0.022em] sm:text-[40px]">
        {greeting}, <span className="italic">{name}</span>.
      </h1>

      <div className="card-raised mt-4 grid overflow-hidden sm:mt-5 sm:grid-cols-[1.25fr_1fr]">
        {/* The one thing to do now */}
        <div className="flex items-end justify-between gap-4 p-5 sm:flex-col sm:items-start sm:justify-between sm:p-7">
          {due > 0 ? (
            <>
              <div>
                <p className="flex items-center gap-2 text-[13px] text-muted">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inset-0 animate-ping rounded-full bg-ember opacity-40 motion-reduce:hidden" />
                    <span className="relative h-2 w-2 rounded-full bg-ember" />
                  </span>
                  Ready to review
                </p>
                <p className="mt-3 font-display text-[56px] leading-[0.9] font-normal tracking-[-0.04em] tabular-nums sm:mt-4 sm:text-[76px]">
                  {due}
                  <span className="ml-2 align-baseline font-sans text-[15px] font-normal tracking-normal text-muted">
                    card{due === 1 ? "" : "s"}
                  </span>
                </p>
              </div>
              <button className="btn btn-primary min-h-12 shrink-0 rounded-full pr-4 pl-5 sm:mt-6" onClick={review}>
                Review now <ArrowRightIcon className="text-[15px]" />
              </button>
            </>
          ) : total === 0 ? (
            <>
              <div>
                <p className="font-display text-[28px] leading-tight tracking-[-0.02em] sm:text-[34px]">Start a deck.</p>
                <p className="mt-1 max-w-xs text-[13.5px] text-muted">Write a few cards. Reviews arrive right before you&apos;d forget them.</p>
              </div>
              <Link href="/new" className="btn btn-primary min-h-12 shrink-0 rounded-full px-5 sm:mt-6">
                <PlusIcon /> New deck
              </Link>
            </>
          ) : (
            <div>
              <p className="font-display text-[28px] leading-tight tracking-[-0.02em] sm:text-[34px]">All caught up.</p>
              <p className="mt-1 text-[13.5px] text-muted">
                {next ? (
                  <>
                    Next review <span className="font-medium text-ink">{next}</span>. We&apos;ll remind you.
                  </>
                ) : (
                  "Study a deck and cards come back right on time."
                )}
              </p>
            </div>
          )}
        </div>

        {/* Where you stand */}
        <dl className="grid grid-cols-3 border-t border-line sm:grid-cols-1 sm:grid-rows-3 sm:border-t-0 sm:border-l [@media(max-height:620px)]:hidden">
          <Stat label="Learned" value={`${pct}%`}>
            <span className="mt-2 block h-[3px] w-full max-w-28 sm:ml-auto sm:w-20 overflow-hidden rounded-full bg-ink/[0.08]">
              <span className="block h-full origin-left rounded-full bg-ink transition-transform duration-700 ease-out" style={{ transform: `scaleX(${pct / 100})` }} />
            </span>
          </Stat>
          <Stat label="Cards" value={String(total)} />
          <Stat label="Next review" value={due > 0 ? "Now" : next ? next.replace(/^in /, "") : "—"} />
        </dl>
      </div>
    </section>
  );
}

function Stat({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className="border-line px-4 py-3.5 not-first:border-l sm:flex sm:items-center sm:justify-between sm:px-7 sm:py-0 sm:not-first:border-t sm:not-first:border-l-0">
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="sm:text-right">
        <span className="font-display text-[22px] leading-tight tracking-[-0.02em] tabular-nums">{value}</span>
        {children}
      </dd>
    </div>
  );
}
