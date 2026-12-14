"use client";

import Link from "next/link";
import PagedGrid from "./PagedGrid";
import { ChevronRightIcon } from "./icons";

export type SubjectCard = { id: string; name: string; course: boolean; topics: number; strong: number; weak: number; started: number };

// Subjects (or courses) with how far you've got: strong topics out of all of them.
export default function SubjectGrid({ subjects }: { subjects: SubjectCard[] }) {
  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <PagedGrid
        items={subjects}
        rowHeight={96}
        minColumn={280}
        gap={10}
        keyOf={(s) => s.id}
        render={(s) => {
          const pct = s.topics ? Math.round((s.strong / s.topics) * 100) : 0;
          return (
            <Link href={`/learn/${s.id}`} className="card card-hover flex h-full flex-col justify-center gap-2 px-4">
              <span className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate font-semibold">{s.name}</span>
                {s.weak > 0 && <span className="chip bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">{s.weak} weak</span>}
                <ChevronRightIcon className="shrink-0 text-muted" />
              </span>
              <span className="h-1.5 overflow-hidden rounded-full bg-ink/[0.07]">
                <span className="block h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
              </span>
              <span className="truncate text-xs text-muted">
                {s.strong} of {s.topics} topics strong · {s.started} started
              </span>
            </Link>
          );
        }}
      />
    </section>
  );
}
