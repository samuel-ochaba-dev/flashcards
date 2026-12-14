"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { tutorStep } from "@/app/study-actions";
import type { TutorAction, TutorView } from "@/lib/tutor";
import FitText from "./FitText";
import PagedGrid from "./PagedGrid";
import PageHeader from "./PageHeader";
import { Busy } from "./Capture";
import { IconTile } from "./Dialog";
import { AlertIcon, BookIcon, CheckIcon, ChevronRightIcon, LayersIcon, SparkIcon, TargetIcon } from "./icons";

const VERDICT = {
  understood: { label: "You've got it", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30" },
  partly: { label: "Partly there", cls: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30" },
  not_yet: { label: "Not yet", cls: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30" },
};

const BUSY: Record<TutorAction["type"], { title: string; hints: string[] }> = {
  answer: { title: "Reading your answer…", hints: ["Checking what you understood…", "Looking for anything missing underneath…"] },
  dontknow: { title: "No problem…", hints: ["Working out where to start…", "Looking for what's missing underneath…"] },
  continue: { title: "Getting the next step ready…", hints: ["Preparing a short lesson or question…", "Lessons are shared, so this gets faster for everyone."] },
  choose: { title: "Checking…", hints: ["One moment…"] },
  learned: { title: "One moment…", hints: ["…"] },
  skip: { title: "Moving on…", hints: ["Saving this one as a flashcard to review…"] },
};

// The tutor: check you understand each idea; when you don't, find the missing word or idea underneath, teach it, then come back.
export default function Tutor({ id, initial, subjectName }: { id: string; initial: TutorView; subjectName: string | null }) {
  const [s, setS] = useState(initial);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<TutorAction["type"] | null>(null);
  const [pending, start] = useTransition();

  const act = (a: TutorAction) =>
    start(async () => {
      setError(null);
      setBusy(a.type);
      const r = await tutorStep(id, a);
      setBusy(null);
      if ("error" in r) return setError(r.error);
      setS(r.state);
      if (a.type === "answer" || a.type === "dontknow" || r.state.phase === "check") setAnswer("");
    });

  const f = s.stack[s.stack.length - 1];
  const mainDone = s.done.filter((d) => d.depth === 0).length;
  const ideaNo = Math.min(s.total, mainDone + (s.phase === "done" ? 0 : 1));
  const eyebrow = s.phase === "done" ? "Session complete" : `Idea ${ideaNo} of ${s.total}${subjectName ? ` · ${subjectName}` : ""}`;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        back="/"
        eyebrow={eyebrow}
        title={s.title}
        actions={
          s.phase !== "done" && (
            <button className="btn btn-ghost min-h-10 px-3 text-sm" disabled={pending} onClick={() => act({ type: "skip" })} title="Skip this idea (it's saved as a card to review)">
              Skip
            </button>
          )
        }
      />
      <div className="mt-3 h-1.5 shrink-0 overflow-hidden rounded-full bg-ink/[0.07]" aria-hidden>
        <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${s.total ? ((mainDone + (s.phase === "done" ? 0 : 0.5)) / s.total) * 100 : 100}%` }} />
      </div>

      {s.stack.length > 1 && s.phase !== "done" && (
        <div className="mt-2 flex shrink-0 items-center gap-1.5 overflow-hidden text-xs text-muted" title={s.stack.map((x) => x.name).join(" › ")}>
          <span className="chip bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30">Going deeper</span>
          <span className="truncate">
            {s.stack.map((x, i) => (
              <span key={i}>
                {i > 0 && " › "}
                <span className={i === s.stack.length - 1 ? "font-semibold text-ink" : ""}>{x.name}</span>
              </span>
            ))}
          </span>
        </div>
      )}

      <div className="mt-3 flex min-h-0 flex-1 flex-col">
        {s.phase === "check" && f && (
          <>
            <div className="card flex min-h-0 flex-[2] flex-col p-4">
              <p className="shrink-0 text-xs font-bold tracking-[0.06em] text-brand-600 uppercase dark:text-brand-300">
                {f.depth > 0 ? `Now: ${f.name}` : f.taught ? `Try again: ${f.name}` : f.name}
              </p>
              <FitText align="start" text={f.question} className="font-semibold" min={13} max={24} />
            </div>
            <textarea
              className="input mt-3 min-h-24 flex-[3] resize-none"
              placeholder="Explain it in your own words. Short is fine; just say what you think."
              value={answer}
              maxLength={2000}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && answer.trim()) act({ type: "answer", text: answer });
              }}
            />
          </>
        )}

        {s.phase === "result" && s.result && f && (
          <>
            <div className="card flex min-h-0 flex-1 flex-col p-4">
              <span className={`chip shrink-0 self-start ring-1 ${VERDICT[s.result.verdict].cls}`}>
                {s.result.verdict === "understood" ? <CheckIcon /> : <AlertIcon />} {VERDICT[s.result.verdict].label}
              </span>
              <FitText align="start" text={s.result.feedback} className="" min={12} max={20} />
            </div>
            <div className="mt-2 flex min-h-0 flex-1 flex-col rounded-2xl bg-surface-2 p-4 ring-1 ring-line">
              <p className="shrink-0 text-xs font-bold tracking-[0.06em] text-muted uppercase">A good answer</p>
              <FitText align="start" text={s.result.modelAnswer} className="" min={12} max={18} />
            </div>
            {f.next === "probe" && s.result.gaps.length > 0 && (
              <p className="mt-2 shrink-0 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                Something underneath might be tripping you up. Quick check on: <b>{s.result.gaps.join(", ")}</b>
              </p>
            )}
          </>
        )}

        {(s.phase === "probe" || s.phase === "probe_result") && s.probe && (
          <>
            <div className="card flex min-h-0 flex-1 flex-col p-4">
              <p className="shrink-0 text-xs font-bold tracking-[0.06em] text-amber-600 uppercase dark:text-amber-300">Quick check · {s.probe.name}</p>
              <FitText align="start" text={s.probe.question} className="font-semibold" min={13} max={22} />
            </div>
            <ul className="mt-2 grid shrink-0 gap-2">
              {s.probe.options.map((o, i) => {
                const shown = s.phase === "probe_result";
                const right = shown && i === s.probe!.answer;
                const wrong = shown && i === s.probe!.chosen && !right;
                return (
                  <li key={i}>
                    <button
                      disabled={shown || pending}
                      onClick={() => act({ type: "choose", index: i })}
                      className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium ring-1 transition disabled:cursor-default ${
                        right
                          ? "bg-emerald-50 text-emerald-800 ring-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/40"
                          : wrong
                            ? "bg-rose-50 text-rose-800 ring-rose-300 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-500/40"
                            : "bg-surface ring-line hover:bg-surface-2"
                      }`}
                    >
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-ink/[0.06] text-xs font-bold">{"ABCD"[i]}</span>
                      <span className="line-clamp-2">{o}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {s.phase === "probe_result" && (
              <p className="mt-2 line-clamp-3 shrink-0 text-sm text-muted">
                {s.probe.chosen === s.probe.answer ? "Right, that's not the problem. " : `That's the gap. We'll fix "${s.probe.name}" first, then come back. `}
                {s.probe.explain}
              </p>
            )}
          </>
        )}

        {s.phase === "lesson" && s.lesson && <Lesson key={s.lesson.name + s.done.length} lesson={s.lesson} pending={pending} onDone={() => act({ type: "learned" })} />}

        {s.phase === "done" && <Done s={s} />}
      </div>

      {error && <p className="mt-3 shrink-0 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}

      {s.phase === "check" && (
        <div className="mt-3 grid shrink-0 grid-cols-[auto_1fr] gap-2">
          <button className="btn btn-secondary min-h-12" disabled={pending} onClick={() => act({ type: "dontknow" })}>
            I don&apos;t know
          </button>
          <button className="btn btn-primary min-h-12" disabled={pending || !answer.trim()} onClick={() => act({ type: "answer", text: answer })}>
            Check my answer
          </button>
        </div>
      )}
      {(s.phase === "result" || s.phase === "probe_result") && f && (
        <button className="btn btn-primary mt-3 min-h-12 w-full shrink-0" disabled={pending} onClick={() => act({ type: "continue" })}>
          {s.phase === "probe_result"
            ? s.probe?.chosen === s.probe?.answer
              ? "Continue"
              : `Teach me "${s.probe?.name}"`
            : f.next === "probe"
              ? "Find the gap"
              : f.next === "lesson"
                ? "Teach me this"
                : "Next"}
          <ChevronRightIcon />
        </button>
      )}

      {busy && busy !== "choose" && busy !== "learned" && <Busy {...BUSY[busy]} />}
    </div>
  );
}

// A short lesson, one step per screen, then the example and the one-line summary.
function Lesson({ lesson, pending, onDone }: { lesson: NonNullable<TutorView["lesson"]>; pending: boolean; onDone: () => void }) {
  const pages = [
    ...lesson.steps.map((t, i) => ({ label: `Step ${i + 1} of ${lesson.steps.length}`, text: t })),
    { label: "Example", text: lesson.example },
    { label: "In one line", text: lesson.summary },
  ];
  const [i, setI] = useState(0);
  const last = i === pages.length - 1;
  return (
    <>
      <div className="card flex min-h-0 flex-1 flex-col p-4 sm:p-5">
        <div className="flex shrink-0 items-center gap-2.5">
          <IconTile tone="brand" size="h-9 w-9">
            <BookIcon />
          </IconTile>
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-[0.06em] text-muted uppercase">{pages[i].label}</p>
            <p className="truncate font-semibold">{lesson.name}</p>
          </div>
        </div>
        <FitText align="start" text={pages[i].text} className={`${last ? "font-semibold text-brand-700 dark:text-brand-200" : ""}`} min={13} max={24} />
        <div className="mt-2 flex shrink-0 justify-center gap-1.5" aria-hidden>
          {pages.map((_, k) => (
            <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? "w-5 bg-brand-500" : "w-1.5 bg-ink/15"}`} />
          ))}
        </div>
      </div>
      <div className="mt-3 grid shrink-0 grid-cols-[auto_1fr] gap-2">
        <button className="btn btn-secondary min-h-12" disabled={i === 0} onClick={() => setI(i - 1)}>
          Back
        </button>
        {last ? (
          <button className="btn btn-primary min-h-12" disabled={pending} onClick={onDone}>
            Got it, test me
          </button>
        ) : (
          <button className="btn btn-primary min-h-12" onClick={() => setI(i + 1)}>
            Next <ChevronRightIcon />
          </button>
        )}
      </div>
    </>
  );
}

const OUTCOME = {
  understood: { label: "Understood", cls: "text-emerald-700 dark:text-emerald-300", icon: <CheckIcon /> },
  repaired: { label: "Fixed a gap", cls: "text-brand-700 dark:text-brand-300", icon: <SparkIcon /> },
  review: { label: "To review", cls: "text-amber-700 dark:text-amber-300", icon: <AlertIcon /> },
};

function Done({ s }: { s: TutorView }) {
  const count = (o: keyof typeof OUTCOME) => s.done.filter((d) => d.outcome === o).length;
  const gaps = s.done.filter((d) => d.depth > 0).length;
  return (
    <>
      <div className="grid shrink-0 grid-cols-3 gap-2">
        {(["understood", "repaired", "review"] as const).map((o) => (
          <div key={o} className="card flex flex-col items-center p-3 text-center">
            <span className={`text-2xl font-bold tabular-nums ${OUTCOME[o].cls}`}>{count(o)}</span>
            <span className="text-xs text-muted">{OUTCOME[o].label}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 shrink-0 text-sm text-muted">
        {gaps > 0 ? `You found and fixed ${gaps} thing${gaps === 1 ? "" : "s"} underneath. ` : ""}
        {s.cards} flashcard{s.cards === 1 ? "" : "s"} added, so you won&apos;t forget.
      </p>
      <div className="mt-2 flex min-h-0 flex-1 flex-col">
        <PagedGrid
          items={s.done.map((d, i) => ({ ...d, key: String(i) }))}
          rowHeight={52}
          minColumn={260}
          keyOf={(d) => d.key}
          render={(d) => (
            <div className="flex h-full items-center gap-3 rounded-xl bg-surface px-3 ring-1 ring-line" style={{ marginLeft: d.depth * 12 }}>
              <span className={OUTCOME[d.outcome].cls}>{OUTCOME[d.outcome].icon}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{d.name}</span>
              {d.depth > 0 && <span className="chip bg-ink/[0.05] text-muted">underneath</span>}
            </div>
          )}
        />
      </div>
      <div className="mt-3 grid shrink-0 grid-cols-2 gap-2">
        {s.subject && s.topic ? (
          <Link href={`/practice/${s.subject}/${s.topic}`} className="btn btn-secondary min-h-12">
            <TargetIcon /> Practise
          </Link>
        ) : (
          <Link href="/cards" className="btn btn-secondary min-h-12">
            <LayersIcon /> Your cards
          </Link>
        )}
        <Link href="/bring" className="btn btn-primary min-h-12">
          Study something else
        </Link>
      </div>
    </>
  );
}
