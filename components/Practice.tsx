"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { answerPractice, startPractice, studyQuestion, type PracticeQuestion } from "@/app/study-actions";
import FitText from "./FitText";
import PageHeader from "./PageHeader";
import { Busy } from "./Capture";
import { CheckIcon, ChevronRightIcon, HelpIcon, RotateIcon, TargetIcon } from "./icons";

type Checked = { chosen: number; correct: boolean; answer: number; explanation: string };

// Exam-style questions on one topic, one at a time, each explained; "I don't get this" opens the tutor on it.
export default function Practice({ subject, topic }: { subject: { id: string; name: string }; topic: { id: string; name: string } }) {
  const router = useRouter();
  const [questions, setQuestions] = useState<PracticeQuestion[] | null>(null);
  const [i, setI] = useState(0);
  const [checked, setChecked] = useState<Checked | null>(null);
  const [score, setScore] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [studying, setStudying] = useState(false);
  const [pending, start] = useTransition();

  const load = useCallback(() => {
    setQuestions(null);
    setError(null);
    setI(0);
    setScore(0);
    setChecked(null);
    startPractice(subject.id, topic.id).then((r) => ("error" in r ? setError(r.error) : setQuestions(r.questions)));
  }, [subject.id, topic.id]);
  const started = useRef(false); // once per visit, even when dev mode runs effects twice (each start can cost an AI call)
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    load();
  }, [load]);

  const q = questions?.[i];
  const finished = questions && i >= questions.length;

  const choose = (k: number) =>
    start(async () => {
      if (!q) return;
      const r = await answerPractice(q.id, k);
      if ("error" in r) return setError(r.error ?? "Couldn't check that.");
      setChecked({ chosen: k, correct: r.correct, answer: r.answer, explanation: r.explanation });
      if (r.correct) setScore((n) => n + 1);
    });

  const explain = () =>
    start(async () => {
      if (!q || !checked) return;
      setStudying(true);
      const r = await studyQuestion(q.id, checked.chosen);
      if ("error" in r) {
        setStudying(false);
        setError(r.error);
      } else router.push(`/session/${r.sessionId}`);
    });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        back={`/learn/${subject.id}?topic=${topic.id}`}
        eyebrow={questions && !finished ? `Question ${i + 1} of ${questions.length} · ${subject.name}` : `Practice · ${subject.name}`}
        title={topic.name}
      />
      {questions && !finished && (
        <div className="mt-3 flex shrink-0 gap-1" aria-hidden>
          {questions.map((_, k) => (
            <span key={k} className={`h-1.5 flex-1 rounded-full ${k < i || (k === i && checked) ? "bg-brand-500" : "bg-ink/10"}`} />
          ))}
        </div>
      )}

      <div className="mt-3 flex min-h-0 flex-1 flex-col">
        {!questions && !error && (
          <div className="card flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
            <span className="grid h-12 w-12 animate-pulse place-items-center rounded-2xl bg-brand-50 text-2xl text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
              <TargetIcon />
            </span>
            <p className="font-semibold">Getting questions ready…</p>
            <p className="max-w-xs text-sm text-muted">The first time anyone practises a topic, the questions are written for it (about 30–60 seconds). After that it&apos;s instant.</p>
          </div>
        )}

        {q && (
          <>
            <div className="card flex min-h-0 flex-1 flex-col p-4">
              <FitText align="start" text={q.stem} className="font-semibold" min={13} max={22} />
            </div>
            <ul className="mt-2 grid shrink-0 gap-2">
              {q.options.map((o, k) => {
                const right = checked && k === checked.answer;
                const wrong = checked && k === checked.chosen && !checked.correct;
                return (
                  <li key={k}>
                    <button
                      disabled={!!checked || pending}
                      onClick={() => choose(k)}
                      className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium ring-1 transition disabled:cursor-default ${
                        right
                          ? "bg-emerald-50 text-emerald-800 ring-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/40"
                          : wrong
                            ? "bg-rose-50 text-rose-800 ring-rose-300 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-500/40"
                            : "bg-surface ring-line hover:bg-surface-2"
                      }`}
                    >
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-ink/[0.06] text-xs font-bold">{"ABCD"[k]}</span>
                      <span className="line-clamp-2">{o}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {checked && (
              <div className="mt-2 flex h-20 shrink-0 flex-col rounded-xl bg-surface-2 px-3 py-1 ring-1 ring-line">
                <FitText align="start" text={`${checked.correct ? "Correct. " : "Not quite. "}${checked.explanation}`} className="text-muted" min={11} max={15} />
              </div>
            )}
          </>
        )}

        {finished && (
          <div className="card flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-2xl text-emerald-600 ring-1 ring-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/25">
              <CheckIcon />
            </span>
            <p className="text-3xl font-bold tabular-nums">
              {score} / {questions.length}
            </p>
            <p className="max-w-xs text-muted">
              {score / questions.length >= 0.7
                ? "Strong. A few more rounds over the coming days and this topic will stick."
                : "Some gaps here. Try “Teach me this topic”, then practise again."}
            </p>
          </div>
        )}
      </div>

      {error && <p className="mt-3 shrink-0 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}

      {checked && q && (
        <div className={`mt-3 grid shrink-0 gap-2 ${checked.correct ? "grid-cols-1" : "grid-cols-2"}`}>
          {!checked.correct && (
            <button className="btn btn-secondary min-h-12" disabled={pending} onClick={explain}>
              <HelpIcon /> I don&apos;t get this
            </button>
          )}
          <button className="btn btn-primary min-h-12" disabled={pending} onClick={() => (setChecked(null), setI(i + 1))}>
            {i + 1 < (questions?.length ?? 0) ? "Next" : "See score"} <ChevronRightIcon />
          </button>
        </div>
      )}
      {(finished || (error && !questions)) && (
        <div className="mt-3 grid shrink-0 grid-cols-2 gap-2">
          <Link href={`/learn/${subject.id}?topic=${topic.id}`} className="btn btn-secondary min-h-12">
            Back to topic
          </Link>
          <button className="btn btn-primary min-h-12" onClick={load}>
            <RotateIcon /> {finished ? "Practise again" : "Try again"}
          </button>
        </div>
      )}

      {studying && <Busy title="Opening the tutor…" hints={["Working out why that answer is right…", "Finding what to check first…"]} />}
    </div>
  );
}
