"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markAnswer } from "@/app/study-actions";
import { buildUpload } from "@/lib/upload";
import PageHeader from "./PageHeader";
import Segmented from "./Segmented";
import { Busy, PhotoPicker } from "./Capture";

// Mark a written (theory / essay) answer: photos or typed question + answer → an examiner-style mark.
export default function MarkCapture({ subjects }: { subjects: { id: string; name: string }[] }) {
  const router = useRouter();
  const [how, setHow] = useState<"photo" | "type">("photo");
  const [subject, setSubject] = useState(subjects[0]?.id ?? "");
  const [photos, setPhotos] = useState<File[]>([]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const ready = how === "photo" ? photos.length > 0 : question.trim().length > 5 && answer.trim().length > 5;

  const submit = () =>
    start(async () => {
      setError(null);
      try {
        const upload =
          how === "photo" ? await buildUpload({ photos }) : { text: `QUESTION:\n${question.trim()}\n\nMY ANSWER:\n${answer.trim()}` };
        const r = await markAnswer({ upload, subject });
        if ("error" in r) setError(r.error);
        else router.push(`/mark/${r.id}`);
      } catch {
        setError("Couldn't send that. Check your connection and try again.");
      }
    });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader back="/" eyebrow="Theory practice" title="Mark my answer" />
      <div className="mt-4 flex shrink-0 flex-wrap items-center gap-2">
        <Segmented
          value={how}
          onChange={setHow}
          options={[
            { value: "photo", label: "Photo" },
            { value: "type", label: "Type" },
          ]}
        />
        {subjects.length > 0 && (
          <select className="input min-w-0 flex-1 py-2" value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Subject">
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        )}
      </div>
      <p className="mt-2 shrink-0 text-sm text-muted">
        {how === "photo" ? "Snap the question and your handwritten answer (both in the photos)." : "Type the question and your answer as you'd write it in the exam."}
      </p>

      <div className="mt-3 flex min-h-0 flex-1 flex-col gap-2">
        {how === "photo" ? (
          <PhotoPicker files={photos} onChange={setPhotos} max={4} />
        ) : (
          <>
            <textarea className="input min-h-16 flex-[2] resize-none" placeholder="The question (with its marks, e.g. [6 marks])" value={question} maxLength={2000} onChange={(e) => setQuestion(e.target.value)} />
            <textarea className="input min-h-24 flex-[3] resize-none" placeholder="Your answer" value={answer} maxLength={5000} onChange={(e) => setAnswer(e.target.value)} />
          </>
        )}
      </div>

      {error && <p className="mt-3 shrink-0 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}
      <button className="btn btn-primary mt-3 min-h-12 w-full shrink-0" disabled={!ready || pending} onClick={submit}>
        Mark it
      </button>
      {pending && <Busy title="Marking like an examiner…" hints={["Reading your answer…", "Checking the points a marker looks for…", "About 15–30 seconds."]} />}
    </div>
  );
}
