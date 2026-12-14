"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { removeCourse, studyTopic } from "@/app/study-actions";
import type { TopicStatus } from "@/lib/study";
import PageHeader from "./PageHeader";
import PagedGrid from "./PagedGrid";
import { DialogHeader, dialogClass } from "./Dialog";
import { Busy } from "./Capture";
import { useConfirm } from "./Confirm";
import { BookIcon, CameraIcon, ChevronRightIcon, SparkIcon, TargetIcon, TrashIcon } from "./icons";

export type TopicRow = { id: string; name: string; status: TopicStatus; attempts: number; correct: number; studied: number };

export const STATUS: Record<TopicStatus, { label: string; cls: string }> = {
  new: { label: "Not started", cls: "bg-ink/[0.05] text-muted" },
  studying: { label: "Started", cls: "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200" },
  weak: { label: "Weak", cls: "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300" },
  strong: { label: "Strong", cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" },
};

// A subject's topics (the syllabus, or a course's outline), with where you stand on each.
export default function Topics({ subject, topics, open }: { subject: { id: string; name: string; course: boolean }; topics: TopicRow[]; open: string | null }) {
  const [openId, setOpenId] = useState(open);
  const confirm = useConfirm();
  const current = topics.find((t) => t.id === openId) ?? null;
  const strong = topics.filter((t) => t.status === "strong").length;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        back="/learn"
        eyebrow={`${strong} of ${topics.length} topics strong`}
        title={subject.name}
        actions={
          subject.course && (
            <button
              className="btn-icon h-10 w-10 text-muted"
              aria-label="Remove course"
              onClick={async () => {
                if (await confirm({ title: "Remove this course?", message: "Its topics go. Your flashcards stay.", confirmLabel: "Remove", danger: true })) await removeCourse(subject.id);
              }}
            >
              <TrashIcon />
            </button>
          )
        }
      />
      <div className="mt-4 flex min-h-0 flex-1 flex-col">
        <PagedGrid
          items={topics}
          rowHeight={64}
          minColumn={300}
          keyOf={(t) => t.id}
          startAt={open ? topics.findIndex((t) => t.id === open) : undefined}
          render={(t, i) => (
            <button onClick={() => setOpenId(t.id)} className="card card-hover flex h-full w-full items-center gap-3 px-3.5 text-left">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-xs font-bold text-muted tabular-nums ring-1 ring-line">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{t.name}</span>
                <span className="block truncate text-xs text-muted">
                  {t.attempts ? `${Math.round((t.correct / t.attempts) * 100)}% of ${t.attempts} questions right` : t.studied ? "Studied" : "Tap to start"}
                </span>
              </span>
              <span className={`chip ${STATUS[t.status].cls}`}>{STATUS[t.status].label}</span>
            </button>
          )}
        />
      </div>
      {current && <TopicSheet key={current.id} subject={subject} topic={current} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function TopicSheet({ subject, topic, onClose }: { subject: { id: string; name: string }; topic: TopicRow; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => ref.current?.showModal(), []);

  const teach = () =>
    start(async () => {
      setError(null);
      const r = await studyTopic(subject.id, topic.id);
      if ("error" in r) setError(r.error);
      else router.push(`/session/${r.sessionId}`);
    });

  const option = "flex min-h-16 w-full items-center gap-3 rounded-xl bg-surface px-3.5 py-2.5 text-left ring-1 ring-line transition hover:bg-brand-50/60 hover:ring-brand-300 dark:hover:bg-brand-500/10";
  const tile = "grid h-10 w-10 shrink-0 place-items-center rounded-xl text-lg ring-1";

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()} className={dialogClass("max-w-md")}>
      <DialogHeader icon={<BookIcon />} title={topic.name} subtitle={`${subject.name} · ${STATUS[topic.status].label}`} onClose={() => ref.current?.close()} />
      <div className="flex flex-col gap-2 px-5 pb-5">
        <button className={option} disabled={pending} onClick={teach}>
          <span className={`${tile} bg-brand-600 text-white ring-brand-600`}>
            <SparkIcon />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Teach me this topic</span>
            <span className="block truncate text-sm text-muted">Idea by idea, checking you understand</span>
          </span>
          <ChevronRightIcon className="text-muted" />
        </button>
        <Link href={`/bring?subject=${subject.id}&topic=${topic.id}`} className={option}>
          <span className={`${tile} bg-surface-2 text-muted ring-line`}>
            <CameraIcon />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Study my own notes on it</span>
            <span className="block truncate text-sm text-muted">Snap your textbook or class notes</span>
          </span>
          <ChevronRightIcon className="text-muted" />
        </Link>
        <Link href={`/practice/${subject.id}/${topic.id}`} className={option}>
          <span className={`${tile} bg-surface-2 text-muted ring-line`}>
            <TargetIcon />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Practise questions</span>
            <span className="block truncate text-sm text-muted">Exam-style, with explanations</span>
          </span>
          <ChevronRightIcon className="text-muted" />
        </Link>
        {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}
      </div>
      {pending && <Busy title="Planning this topic…" hints={["Breaking it into ideas…", "Plans are shared, so the next student gets it instantly."]} />}
    </dialog>
  );
}
