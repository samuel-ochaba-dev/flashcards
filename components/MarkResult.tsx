"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { studyMark } from "@/app/study-actions";
import type { MarkT } from "@/lib/ai/tasks";
import FitText from "./FitText";
import PageHeader from "./PageHeader";
import Segmented from "./Segmented";
import { Busy } from "./Capture";
import { AlertIcon, CheckIcon, SparkIcon } from "./icons";

type Tab = "missing" | "good" | "better" | "tip";

// An examiner-style mark: score, what was missing, what was good, a full-marks answer and a technique tip.
export default function MarkResult({ id, mark, subject }: { id: string; mark: MarkT; subject: { id: string; name: string } | null }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(mark.missing.length ? "missing" : "good");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const pct = mark.out_of ? mark.score / mark.out_of : 0;

  const study = () =>
    start(async () => {
      setError(null);
      const r = await studyMark(id);
      if ("error" in r) setError(r.error);
      else router.push(`/session/${r.sessionId}`);
    });

  const list = (items: string[], icon: React.ReactNode, cls: string) => (
    <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
      {items.map((x, i) => (
        <li key={i} className="flex min-h-0 items-start gap-2.5 rounded-xl bg-surface px-3 py-2.5 text-sm ring-1 ring-line">
          <span className={`mt-0.5 shrink-0 ${cls}`}>{icon}</span>
          <span className="line-clamp-3">{x}</span>
        </li>
      ))}
      {!items.length && <li className="text-sm text-muted">Nothing here.</li>}
    </ul>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader back="/mark" eyebrow={subject ? `Marked · ${subject.name}` : "Marked"} title={`${mark.score} of ${mark.out_of} marks`} />

      <section className="mt-4 flex shrink-0 items-center gap-4 rounded-2xl bg-surface p-4 ring-1 ring-line shadow-[var(--shadow-card)]">
        <div
          className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-lg font-bold tabular-nums ${
            pct >= 0.7 ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" : pct >= 0.45 ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
          }`}
        >
          {mark.score}/{mark.out_of}
        </div>
        <p className="line-clamp-3 min-w-0 flex-1 text-sm">{mark.summary}</p>
      </section>
      <div className="mt-2 flex h-16 shrink-0 flex-col rounded-xl bg-surface-2 px-3 py-1 ring-1 ring-line" title={mark.question}>
        <FitText align="start" text={`Q: ${mark.question}`} className="text-muted" min={11} max={15} />
      </div>

      <div className="mt-3 shrink-0 overflow-hidden">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "missing", label: "Missed" },
            { value: "good", label: "Good" },
            { value: "better", label: "Model" },
            { value: "tip", label: "Tip" },
          ]}
        />
      </div>

      <div className="mt-3 flex min-h-0 flex-1 flex-col">
        {tab === "missing" && list(mark.missing, <AlertIcon />, "text-rose-600 dark:text-rose-300")}
        {tab === "good" && list(mark.good, <CheckIcon />, "text-emerald-600 dark:text-emerald-300")}
        {tab === "better" && (
          <div className="card flex min-h-0 flex-1 flex-col p-4">
            <FitText align="start" text={mark.better_answer} min={11} max={17} />
          </div>
        )}
        {tab === "tip" && (
          <div className="card flex min-h-0 flex-1 flex-col p-4">
            <FitText align="start" text={mark.tip} className="font-semibold" min={13} max={22} />
          </div>
        )}
      </div>

      {error && <p className="mt-3 shrink-0 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}
      <div className="mt-3 grid shrink-0 grid-cols-2 gap-2">
        <Link href="/mark" className="btn btn-secondary min-h-12">
          Mark another
        </Link>
        <button className="btn btn-primary min-h-12" disabled={pending || !mark.missing.length} onClick={study}>
          <SparkIcon /> Study what I missed
        </button>
      </div>
      {pending && <Busy title="Opening the tutor…" hints={["Turning the missed points into ideas to check…"]} />}
    </div>
  );
}
