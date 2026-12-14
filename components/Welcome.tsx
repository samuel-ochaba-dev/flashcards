"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveProfile } from "@/app/study-actions";
import { JAMB, TRACKS, subjectsFor, type Track } from "@/lib/syllabus";
import { LogoMark } from "./Logo";
import PagedGrid from "./PagedGrid";
import { ArrowLeftIcon, CheckIcon } from "./icons";

type Initial = { track: Track | null; subjects: string[]; examDate: string | null; target: number | null; adult: boolean | null; guardianOk: boolean };

// Set up (or change) what you're studying for: exam, subjects, date, and age consent.
export default function Welcome({ name, initial }: { name: string; initial: Initial }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [track, setTrack] = useState<Track | null>(initial.track);
  const [subjects, setSubjects] = useState<string[]>(initial.subjects);
  const [examDate, setExamDate] = useState(initial.examDate ?? "");
  const [target, setTarget] = useState(initial.target ? String(initial.target) : "");
  const [adult, setAdult] = useState<boolean | null>(initial.adult);
  const [guardianOk, setGuardianOk] = useState(initial.guardianOk);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const steps = track === "uni" ? ["exam", "date", "age"] : ["exam", "subjects", "date", "age"];
  const current = steps[step];
  const options = track ? subjectsFor(track) : [];
  const jamb = track === "jamb";

  const pickTrack = (t: Track) => {
    setTrack(t);
    setSubjects((s) => (t === "jamb" ? [JAMB.compulsory, ...s.filter((x) => x !== JAMB.compulsory)].slice(0, JAMB.picks + 1) : s));
    setStep(1);
  };
  const toggle = (id: string) => {
    if (jamb && id === JAMB.compulsory) return;
    setSubjects((s) => (s.includes(id) ? s.filter((x) => x !== id) : jamb && s.length >= JAMB.picks + 1 ? s : [...s, id]));
  };
  const subjectsOk = jamb ? subjects.length === JAMB.picks + 1 : subjects.length > 0;

  const finish = () =>
    start(async () => {
      setError(null);
      const r = await saveProfile({
        track: track!,
        subjects: track === "uni" ? [] : subjects,
        examDate: examDate || null,
        target: target ? Number(target) : null,
        adult: adult === true,
        guardianOk,
      });
      if ("error" in r && r.error) setError(r.error);
      else router.push("/");
    });

  const next = () => (step < steps.length - 1 ? setStep(step + 1) : finish());
  const canNext =
    current === "exam" ? !!track : current === "subjects" ? subjectsOk : current === "age" ? adult === true || (adult === false && guardianOk) : true;

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col">
      <header className="flex shrink-0 items-center gap-3">
        {step > 0 ? (
          <button className="btn-icon h-10 w-10 bg-surface text-ink ring-1 ring-line" aria-label="Back" onClick={() => setStep(step - 1)}>
            <ArrowLeftIcon />
          </button>
        ) : (
          <LogoMark className="h-10 w-10" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">
            Step {step + 1} of {steps.length}
          </p>
          <h1 className="line-clamp-2 text-base leading-tight font-bold sm:text-xl">
            {current === "exam" && `Welcome, ${name}. What are you studying for?`}
            {current === "subjects" && (jamb ? "Your JAMB subjects" : "Your subjects")}
            {current === "date" && "When is the exam?"}
            {current === "age" && "One last thing"}
          </h1>
        </div>
      </header>
      <div className="mt-3 flex shrink-0 gap-1" aria-hidden>
        {steps.map((s, i) => (
          <span key={s} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-brand-500" : "bg-ink/10"}`} />
        ))}
      </div>

      <div className="mt-4 flex min-h-0 flex-1 flex-col">
        {current === "exam" && (
          <PagedGrid
            items={TRACKS}
            rowHeight={76}
            keyOf={(t) => t.id}
            render={(t) => (
              <button
                onClick={() => pickTrack(t.id)}
                className={`card card-hover flex h-full w-full items-center gap-3 px-4 text-left ${track === t.id ? "ring-2 ring-brand-500" : ""}`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t.name}</span>
                  <span className="block truncate text-sm text-muted">{t.blurb}</span>
                </span>
                {track === t.id && <CheckIcon className="text-brand-600" />}
              </button>
            )}
          />
        )}

        {current === "subjects" && (
          <>
            <p className="mb-3 shrink-0 text-sm text-muted">
              {jamb ? `Use of English is compulsory. Pick ${JAMB.picks} more (${subjects.length - 1}/${JAMB.picks}).` : "Pick every subject you're writing."}
            </p>
            <PagedGrid
              items={options}
              rowHeight={52}
              minColumn={170}
              keyOf={(s) => s.id}
              render={(s) => {
                const on = subjects.includes(s.id);
                const locked = jamb && s.id === JAMB.compulsory;
                return (
                  <button
                    onClick={() => toggle(s.id)}
                    aria-pressed={on}
                    disabled={locked}
                    className={`flex h-full w-full items-center gap-2 rounded-xl px-3 text-left text-sm font-semibold ring-1 transition disabled:cursor-default ${
                      on ? "bg-brand-50 text-brand-800 ring-brand-300 dark:bg-brand-500/15 dark:text-brand-200 dark:ring-brand-500/40" : "bg-surface ring-line hover:bg-surface-2"
                    }`}
                  >
                    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md text-xs ${on ? "bg-brand-600 text-white" : "ring-1 ring-line"}`}>{on && <CheckIcon />}</span>
                    <span className="truncate">{s.name}</span>
                  </button>
                );
              }}
            />
          </>
        )}

        {current === "date" && (
          <div className="card space-y-4 p-5">
            <label className="block">
              <span className="label">Exam date (optional)</span>
              <input type="date" className="input" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
            </label>
            {jamb && (
              <label className="block">
                <span className="label">Target score (out of 400, optional)</span>
                <input type="number" inputMode="numeric" min={100} max={400} className="input" placeholder="e.g. 250" value={target} onChange={(e) => setTarget(e.target.value)} />
              </label>
            )}
            {track === "uni" && <p className="text-sm text-muted">You&apos;ll add your courses next, on the Learn tab: type a course name or snap its outline.</p>}
          </div>
        )}

        {current === "age" && (
          <div className="card space-y-3 p-5">
            <p className="text-sm text-muted">The app keeps your study progress so the tutor knows what you&apos;ve covered. How old are you?</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                [true, "18 or older"],
                [false, "Under 18"],
              ].map(([v, label]) => (
                <button
                  key={String(v)}
                  onClick={() => setAdult(v as boolean)}
                  className={`btn min-h-12 ring-1 ${adult === v ? "bg-brand-50 text-brand-800 ring-brand-300 dark:bg-brand-500/15 dark:text-brand-200" : "bg-surface ring-line"}`}
                >
                  {label as string}
                </button>
              ))}
            </div>
            {adult === false && (
              <label className="flex items-start gap-3 rounded-xl bg-surface-2 p-3 text-sm ring-1 ring-line">
                <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" checked={guardianOk} onChange={(e) => setGuardianOk(e.target.checked)} />
                <span>My parent or guardian knows I&apos;m using this app and agrees to it keeping my study progress.</span>
              </label>
            )}
          </div>
        )}
      </div>

      {error && <p className="mt-3 shrink-0 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}
      {current !== "exam" && (
        <button className="btn btn-primary mt-3 min-h-12 w-full shrink-0" disabled={!canNext || pending} onClick={next}>
          {pending ? "Saving…" : step === steps.length - 1 ? "Start studying" : "Continue"}
        </button>
      )}
    </div>
  );
}
