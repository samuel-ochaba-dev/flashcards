"use client";

import { useState } from "react";
import Link from "next/link";
import type { MockResult } from "@/lib/mock";
import type { Question } from "@/lib/study";
import FitText from "./FitText";
import PageHeader from "./PageHeader";
import PagedGrid from "./PagedGrid";
import Pager from "./Pager";
import Segmented from "./Segmented";
import { ChevronRightIcon } from "./icons";

// After a mock: the score, each subject, the topics to work on, and every question with the right answer.
export default function MockResults({
  result,
  answers,
  questions,
  subjects,
}: {
  result: MockResult;
  answers: Record<string, number>;
  questions: Question[];
  subjects: { id: string; name: string }[];
}) {
  const [tab, setTab] = useState<"scores" | "weak" | "review">("scores");
  const [r, setR] = useState(0);
  const jamb = result.outOf !== 100;
  const name = (id: string) => subjects.find((s) => s.id === id)?.name ?? id;
  const q = questions[r];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader back="/mock" eyebrow={`Mock result · ${result.score}${jamb ? ` / ${result.outOf}` : "%"}`} title={subjects.map((s) => s.name).join(", ")} />

      {/* The answer review needs the room; the score stays in the header. */}
      <section className={`mt-4 shrink-0 items-center gap-4 rounded-2xl bg-linear-to-br from-brand-600 to-fuchsia-600 p-4 text-white sm:p-5 ${tab === "review" ? "hidden" : "flex"}`}>
        <div>
          <p className="text-4xl font-bold tabular-nums">
            {result.score}
            <span className="text-xl font-semibold text-white/70">{jamb ? ` / ${result.outOf}` : "%"}</span>
          </p>
          <p className="text-sm text-white/80">
            {result.correct} of {result.total} right
          </p>
        </div>
        <p className="min-w-0 flex-1 text-sm text-white/85">
          {result.score / result.outOf >= 0.7 ? "Strong paper. Keep the weak topics warm and take another mock in a few days." : "Your weak topics are below. Fix those first; that's the fastest way up."}
        </p>
      </section>

      <div className="mt-3 shrink-0">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "scores", label: "Subjects" },
            { value: "weak", label: "Weak topics" },
            { value: "review", label: "Answers" },
          ]}
        />
      </div>

      <div className="mt-3 flex min-h-0 flex-1 flex-col">
        {tab === "scores" && (
          <PagedGrid
            items={result.subjects}
            rowHeight={72}
            minColumn={280}
            keyOf={(s) => s.id}
            render={(s) => (
              <div className="card flex h-full flex-col justify-center gap-1.5 px-4">
                <span className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-semibold">{s.name}</span>
                  <span className="font-bold tabular-nums">{jamb ? `${s.score} / 100` : `${s.score}%`}</span>
                </span>
                <span className="h-2 overflow-hidden rounded-full bg-ink/[0.07]">
                  <span className={`block h-full rounded-full ${s.score >= 70 ? "bg-emerald-500" : s.score >= 50 ? "bg-amber-500" : "bg-rose-500"}`} style={{ width: `${s.score}%` }} />
                </span>
                <span className="text-xs text-muted">
                  {s.correct} of {s.total} right
                </span>
              </div>
            )}
          />
        )}

        {tab === "weak" &&
          (result.weakTopics.length ? (
            <PagedGrid
              items={result.weakTopics}
              rowHeight={64}
              minColumn={280}
              keyOf={(w) => `${w.subject}/${w.topic}`}
              render={(w) => (
                <Link href={`/learn/${w.subject}?topic=${w.topic}`} className="card card-hover flex h-full items-center gap-3 px-3.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{w.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {name(w.subject)} · {w.wrong} wrong
                    </span>
                  </span>
                  <span className="text-sm font-semibold text-brand-600 dark:text-brand-300">Study</span>
                  <ChevronRightIcon className="text-muted" />
                </Link>
              )}
            />
          ) : (
            <p className="text-muted">Nothing missed. Well done.</p>
          ))}

        {tab === "review" && q && (
          <>
            <div className="card flex min-h-0 flex-1 flex-col p-4">
              <p className="shrink-0 text-xs font-bold tracking-[0.06em] text-muted uppercase">
                {name(q.subject)} · {r + 1} of {questions.length}
                {answers[q.id] === undefined ? " · not answered" : answers[q.id] === q.answer ? " · right" : " · wrong"}
              </p>
              <FitText align="start" text={q.stem} className="font-medium" min={12} max={18} />
            </div>
            <ul className="mt-2 grid shrink-0 gap-1.5">
              {q.options.map((o, k) => (
                <li
                  key={k}
                  className={`flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-1.5 text-sm ring-1 ${
                    k === q.answer
                      ? "bg-emerald-50 text-emerald-800 ring-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/40"
                      : k === answers[q.id]
                        ? "bg-rose-50 text-rose-800 ring-rose-300 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-500/40"
                        : "bg-surface ring-line"
                  }`}
                >
                  <span className="w-4 shrink-0 text-xs font-bold">{"ABCD"[k]}</span>
                  <span className="line-clamp-2">{o}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex h-16 shrink-0 flex-col rounded-xl bg-surface-2 px-3 py-0.5 ring-1 ring-line">
              <FitText align="start" text={q.explanation} className="text-muted" min={11} max={14} />
            </div>
            <div className="mt-2 shrink-0">
              <Pager page={r} pages={questions.length} onChange={setR} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
