"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { answerMock, finishMock } from "@/app/study-actions";
import FitText from "./FitText";
import { DialogHeader, dialogClass } from "./Dialog";
import { useConfirm } from "./Confirm";
import { ArrowLeftIcon, ArrowRightIcon, FlagIcon, GridIcon, TimerIcon } from "./icons";

type Q = { id: string; subject: string; stem: string; options: string[] };

const clock = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(sec).padStart(2, "0")}`;
};

// A timed CBT-style paper: subject tabs, one question at a time, a question palette, A–D / N / P keys like the real thing.
export default function MockExam({
  id,
  subjects,
  questions,
  secondsLeft,
  answers: saved,
}: {
  id: string;
  subjects: { id: string; name: string }[];
  questions: Q[];
  secondsLeft: number;
  answers: Record<string, number>;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [answers, setAnswers] = useState(saved);
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(secondsLeft);
  const [palette, setPalette] = useState(false);
  const [failed, setFailed] = useState(false);
  const [submitting, start] = useTransition();
  const endsAt = useRef(Date.now() + secondsLeft * 1000);
  const done = useRef(false);

  const q = questions[i];
  const subjectIndex = (sid: string) => questions.findIndex((x) => x.subject === sid);
  const answered = Object.keys(answers).filter((k) => questions.some((x) => x.id === k)).length;

  const submit = useCallback(() => {
    if (done.current) return;
    done.current = true;
    start(async () => {
      await finishMock(id);
      router.refresh();
    });
  }, [id, router]);

  useEffect(() => {
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((endsAt.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) submit();
    }, 1000);
    return () => clearInterval(t);
  }, [submit]);

  const choose = useCallback(
    (k: number) => {
      if (!q || done.current) return;
      setAnswers((a) => ({ ...a, [q.id]: k }));
      answerMock(id, q.id, k).then(
        () => setFailed(false),
        () => setFailed(true),
      );
    },
    [id, q],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (palette || e.metaKey || e.ctrlKey || (e.target as HTMLElement).closest("input,textarea,dialog")) return;
      const k = e.key.toLowerCase();
      const idx = "abcd".indexOf(k);
      if (idx >= 0 && q && idx < q.options.length) choose(idx);
      else if (k === "n" || e.key === "ArrowRight") setI((x) => Math.min(questions.length - 1, x + 1));
      else if (k === "p" || e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, palette, q, questions.length]);

  const askSubmit = async () => {
    const blank = questions.length - answered;
    if (
      await confirm({
        title: "Submit your paper?",
        message: blank ? `${blank} question${blank === 1 ? " is" : "s are"} unanswered. You can't change answers after this.` : "You can't change answers after this.",
        confirmLabel: "Submit",
      })
    )
      submit();
  };

  if (!q) return null;
  const inSubject = questions.filter((x) => x.subject === q.subject);
  const numberInSubject = inSubject.findIndex((x) => x.id === q.id) + 1;
  const low = left <= 300;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 items-center gap-2">
        <div className={`chip h-10 gap-1.5 px-3 text-sm tabular-nums ring-1 ${low ? "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30" : "bg-surface ring-line"}`}>
          <TimerIcon /> {clock(left)}
        </div>
        <span className="min-w-0 flex-1 truncate text-sm text-muted">
          {answered}/{questions.length} answered{failed ? " · not saving, check your connection" : ""}
        </span>
        <button className="btn btn-primary min-h-10 px-4 text-sm" disabled={submitting} onClick={askSubmit}>
          {submitting ? "Marking…" : "Submit"}
        </button>
      </header>

      {subjects.length > 1 && (
        <div className="mt-3 grid shrink-0 gap-1 rounded-xl bg-ink/[0.05] p-1 ring-1 ring-line" style={{ gridTemplateColumns: `repeat(${subjects.length}, minmax(0, 1fr))` }}>
          {subjects.map((s) => (
            <button
              key={s.id}
              onClick={() => setI(Math.max(0, subjectIndex(s.id)))}
              className={`min-h-9 truncate rounded-lg px-2 text-xs font-semibold sm:text-sm ${q.subject === s.id ? "bg-surface text-ink shadow-sm ring-1 ring-line" : "text-muted"}`}
              title={s.name}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 flex shrink-0 items-center justify-between">
        <p className="text-sm font-bold">
          Question {numberInSubject} <span className="font-normal text-muted">of {inSubject.length}</span>
        </p>
        <button
          aria-pressed={flags.has(q.id)}
          onClick={() => setFlags((f) => (f.has(q.id) ? (f.delete(q.id), new Set(f)) : new Set(f).add(q.id)))}
          className={`chip h-8 px-3 ring-1 ${flags.has(q.id) ? "bg-amber-50 text-amber-700 ring-amber-300 dark:bg-amber-500/15 dark:text-amber-300" : "bg-surface text-muted ring-line"}`}
        >
          <FlagIcon /> {flags.has(q.id) ? "Flagged" : "Flag"}
        </button>
      </div>

      <div className="card mt-2 flex min-h-0 flex-1 flex-col p-4">
        <FitText align="start" text={q.stem} className="font-medium" min={12} max={20} />
      </div>
      <ul className="mt-2 grid shrink-0 gap-2">
        {q.options.map((o, k) => {
          const on = answers[q.id] === k;
          return (
            <li key={k}>
              <button
                onClick={() => choose(k)}
                aria-pressed={on}
                className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium ring-1 transition ${
                  on ? "bg-brand-50 text-brand-900 ring-brand-400 dark:bg-brand-500/15 dark:text-brand-100 dark:ring-brand-500/50" : "bg-surface ring-line hover:bg-surface-2"
                }`}
              >
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs font-bold ${on ? "bg-brand-600 text-white" : "bg-ink/[0.06]"}`}>{"ABCD"[k]}</span>
                <span className="line-clamp-2">{o}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 grid shrink-0 grid-cols-[1fr_auto_1fr] gap-2">
        <button className="btn btn-secondary min-h-12" disabled={i === 0} onClick={() => setI(i - 1)}>
          <ArrowLeftIcon /> Previous
        </button>
        <button className="btn btn-secondary min-h-12 px-4" aria-label="All questions" onClick={() => setPalette(true)}>
          <GridIcon />
        </button>
        <button className="btn btn-primary min-h-12" disabled={i === questions.length - 1} onClick={() => setI(i + 1)}>
          Next <ArrowRightIcon />
        </button>
      </div>

      {palette && <Palette questions={questions} subjects={subjects} answers={answers} flags={flags} current={i} onPick={setI} onClose={() => setPalette(false)} />}
    </div>
  );
}

function Palette({
  questions,
  subjects,
  answers,
  flags,
  current,
  onPick,
  onClose,
}: {
  questions: Q[];
  subjects: { id: string; name: string }[];
  answers: Record<string, number>;
  flags: Set<string>;
  current: number;
  onPick: (i: number) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [sid, setSid] = useState(questions[current]?.subject ?? subjects[0]?.id);
  useEffect(() => ref.current?.showModal(), []);
  const list = questions.map((q, i) => ({ q, i })).filter((x) => x.q.subject === sid);

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()} className={dialogClass("max-w-md")}>
      <DialogHeader icon={<GridIcon />} title="All questions" subtitle="Tap one to go to it" onClose={() => ref.current?.close()} />
      {subjects.length > 1 && (
        <div className="mx-5 mb-3 grid gap-1 rounded-xl bg-ink/[0.05] p-1" style={{ gridTemplateColumns: `repeat(${subjects.length}, minmax(0, 1fr))` }}>
          {subjects.map((s) => (
            <button key={s.id} onClick={() => setSid(s.id)} className={`min-h-8 truncate rounded-lg px-1 text-xs font-semibold ${sid === s.id ? "bg-surface shadow-sm ring-1 ring-line" : "text-muted"}`}>
              {s.name}
            </button>
          ))}
        </div>
      )}
      <div className="grid grid-cols-10 gap-1 px-5 pb-3">
        {list.map(({ q, i }, n) => (
          <button
            key={q.id}
            onClick={() => (onPick(i), ref.current?.close())}
            className={`relative grid aspect-square place-items-center rounded-md text-xs font-semibold tabular-nums ring-1 ${
              i === current ? "ring-2 ring-brand-500" : "ring-line"
            } ${answers[q.id] !== undefined ? "bg-brand-600 text-white" : "bg-surface"}`}
          >
            {n + 1}
            {flags.has(q.id) && <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-amber-500" />}
          </button>
        ))}
      </div>
      <div className="flex gap-4 px-5 pb-5 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-brand-600" /> Answered
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-500" /> Flagged
        </span>
      </div>
    </dialog>
  );
}
