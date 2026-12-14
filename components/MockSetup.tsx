"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startMock } from "@/app/study-actions";
import { mockPlan, type MockSize } from "@/lib/mock-plan";
import { JAMB, type Track } from "@/lib/syllabus";
import PagedGrid from "./PagedGrid";
import Segmented from "./Segmented";
import { Busy } from "./Capture";
import { CheckIcon, ChevronRightIcon, TimerIcon } from "./icons";

export type PastMock = { id: string; when: string; subjects: string[]; questions: number; score: string | null; live: boolean };

// Pick subjects and length, start a timed CBT-style mock; past mocks below.
export default function MockSetup({ track, subjects, past }: { track: Track; subjects: { id: string; name: string }[]; past: PastMock[] }) {
  const router = useRouter();
  const jamb = track === "jamb";
  const [picked, setPicked] = useState<string[]>(() => (jamb ? subjects.map((s) => s.id) : subjects.slice(0, 1).map((s) => s.id)));
  const [size, setSize] = useState<MockSize>("quick");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const plan = mockPlan(track, picked.length, size, picked);
  const total = plan.counts.reduce((a, b) => a + b, 0);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const go = () =>
    start(async () => {
      setError(null);
      const r = await startMock(picked, size);
      if ("error" in r) setError(r.error);
      else router.push(`/mock/${r.id}`);
    });

  if (!subjects.length) {
    return (
      <div className="card flex min-h-0 flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="text-lg font-bold">Add a course first</p>
        <p className="max-w-xs text-muted">Mocks are built from your subjects&apos; topics.</p>
        <Link href="/learn" className="btn btn-primary mt-2">
          Go to Learn
        </Link>
      </div>
    );
  }

  return (
    <>
      <section className="card shrink-0 p-4">
        <div className="flex flex-wrap gap-1.5">
          {subjects.map((s) => {
            const on = picked.includes(s.id);
            return (
              <button
                key={s.id}
                aria-pressed={on}
                onClick={() => toggle(s.id)}
                className={`chip h-9 max-w-full gap-1.5 px-3 text-sm ring-1 transition ${
                  on ? "bg-brand-50 text-brand-800 ring-brand-300 dark:bg-brand-500/15 dark:text-brand-200 dark:ring-brand-500/40" : "bg-surface text-muted ring-line hover:text-ink"
                }`}
              >
                {on && <CheckIcon />}
                <span className="truncate">{s.name}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <Segmented
            value={size}
            onChange={setSize}
            options={[
              { value: "quick", label: "Quick" },
              { value: "full", label: jamb ? "Full UTME" : "Full paper" },
            ]}
          />
          <p className="text-sm text-muted tabular-nums">
            {total} questions · {plan.minutes} min
          </p>
        </div>
        {jamb && size === "full" && picked.length !== JAMB.picks + 1 && <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">The real UTME is all 4 of your subjects.</p>}
        {error && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}
        <button className="btn btn-primary mt-3 min-h-12 w-full" disabled={!picked.length || pending} onClick={go}>
          <TimerIcon /> Start the clock
        </button>
      </section>

      <section className="flex min-h-0 flex-1 flex-col">
        <h2 className="mb-2 shrink-0 font-bold">
          Past mocks <span className="ml-1 font-semibold text-muted">{past.length}</span>
        </h2>
        {past.length ? (
          <PagedGrid
            items={past}
            rowHeight={64}
            minColumn={300}
            keyOf={(m) => m.id}
            render={(m) => (
              <Link href={`/mock/${m.id}`} className="card card-hover flex h-full items-center gap-3 px-3.5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{m.subjects.join(", ")}</span>
                  <span className="block truncate text-xs text-muted">
                    {new Date(m.when).toLocaleDateString([], { day: "numeric", month: "short" })} · {m.questions} questions
                  </span>
                </span>
                {m.live ? (
                  <span className="chip bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">In progress</span>
                ) : (
                  <span className="text-sm font-bold tabular-nums">{m.score ?? "Ended"}</span>
                )}
                <ChevronRightIcon className="text-muted" />
              </Link>
            )}
          />
        ) : (
          <p className="text-sm text-muted">Your scores show up here. Most students take a quick mock every few days and a full one each week.</p>
        )}
      </section>

      {pending && <Busy title="Setting your paper…" hints={["Picking questions across the syllabus…", "New topics take a moment the first time."]} />}
    </>
  );
}
