"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { bringMaterial } from "@/app/study-actions";
import { buildUpload } from "@/lib/upload";
import PageHeader from "./PageHeader";
import { Busy, PdfPicker, PhotoPicker } from "./Capture";
import { CameraIcon, FileIcon, HelpIcon, TypeIcon } from "./icons";

export type BringMode = "photo" | "pdf" | "text" | "wrong";

const TABS: { id: BringMode; label: string; title: string; icon: React.ReactNode }[] = [
  { id: "photo", label: "Photo", title: "Snap a page", icon: <CameraIcon /> },
  { id: "pdf", label: "PDF", title: "Upload a PDF", icon: <FileIcon /> },
  { id: "text", label: "Type", title: "Type or paste", icon: <TypeIcon /> },
  { id: "wrong", label: "Got it wrong", title: "A question you got wrong", icon: <HelpIcon /> },
];

// "Bring something to study": a page, a PDF, some text or a question you missed → a tutor session.
export default function Bring({
  mode: initialMode,
  subjects,
  subject: initialSubject,
  topic,
}: {
  mode: BringMode;
  subjects: { id: string; name: string }[];
  subject: string | null;
  topic: { id: string; name: string } | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);
  const [subject, setSubject] = useState(initialSubject ?? "");
  const [photos, setPhotos] = useState<File[]>([]);
  const [pdf, setPdf] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [wrongHow, setWrongHow] = useState<"type" | "photo">("type");
  const [chosen, setChosen] = useState("");
  const [correct, setCorrect] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const ready =
    mode === "photo" ? photos.length > 0 : mode === "pdf" ? !!pdf : mode === "text" ? text.trim().length > 20 : wrongHow === "type" ? text.trim().length > 5 : photos.length > 0;

  const submit = () =>
    start(async () => {
      setError(null);
      try {
        const upload = await buildUpload({
          photos: mode === "photo" || (mode === "wrong" && wrongHow === "photo") ? photos : [],
          pdf: mode === "pdf" ? pdf : null,
          text: mode === "text" || (mode === "wrong" && wrongHow === "type") ? text : "",
        });
        const r = await bringMaterial({
          kind: mode,
          upload,
          subject: subject || null,
          topic: topic?.id ?? null,
          wrong: mode === "wrong" ? { chosen: chosen.trim() || undefined, correct: correct.trim() || undefined } : undefined,
        });
        if ("error" in r) setError(r.error);
        else router.push(`/session/${r.sessionId}`);
      } catch {
        setError("Couldn't send that. Check your connection and try again.");
      }
    });

  const current = TABS.find((t) => t.id === mode)!;
  const back = topic && initialSubject ? `/learn/${initialSubject}?topic=${topic.id}` : "/";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader back={back} eyebrow={topic ? `Bring your notes on` : "Study something"} title={topic ? topic.name : current.title} />

      <div role="tablist" className="mt-4 grid shrink-0 grid-cols-4 gap-1 rounded-xl bg-ink/[0.05] p-1 ring-1 ring-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={mode === t.id}
            onClick={() => (setMode(t.id), setError(null))}
            className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-[11px] font-semibold transition sm:flex-row sm:gap-1.5 sm:text-sm ${
              mode === t.id ? "bg-surface text-ink shadow-[0_1px_3px_rgb(16_24_40/0.12)] ring-1 ring-line" : "text-muted hover:text-ink"
            }`}
          >
            <span className="text-base">{t.icon}</span>
            <span className="truncate">{t.label}</span>
          </button>
        ))}
      </div>

      {!topic && subjects.length > 0 && (
        <label className="mt-3 flex shrink-0 items-center gap-2">
          <span className="shrink-0 text-sm font-semibold text-muted">Subject</span>
          <select className="input py-2" value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">Let the tutor work it out</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="mt-3 flex min-h-0 flex-1 flex-col">
        {mode === "photo" && <PhotoPicker files={photos} onChange={setPhotos} />}
        {mode === "pdf" && <PdfPicker file={pdf} onChange={setPdf} onError={setError} />}
        {mode === "text" && (
          <textarea
            className="input min-h-0 flex-1 resize-none"
            placeholder="Paste or type what you're studying: a definition, a paragraph from your notes, a past question…"
            value={text}
            maxLength={8000}
            onChange={(e) => setText(e.target.value)}
          />
        )}
        {mode === "wrong" && (
          <>
            <div className="mb-2 flex shrink-0 items-center gap-2 text-sm">
              <span className="text-muted">The question:</span>
              {(["type", "photo"] as const).map((h) => (
                <button
                  key={h}
                  onClick={() => setWrongHow(h)}
                  aria-pressed={wrongHow === h}
                  className={`chip h-8 px-3 ring-1 ${wrongHow === h ? "bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-200 dark:ring-brand-500/40" : "bg-surface text-muted ring-line"}`}
                >
                  {h === "type" ? "Type it" : "Photo"}
                </button>
              ))}
            </div>
            {wrongHow === "type" ? (
              <textarea
                className="input min-h-0 flex-1 resize-none"
                placeholder="The question, with its options if it had any"
                value={text}
                maxLength={3000}
                onChange={(e) => setText(e.target.value)}
              />
            ) : (
              <PhotoPicker files={photos} onChange={setPhotos} max={2} compact />
            )}
            <div className="mt-2 grid shrink-0 grid-cols-2 gap-2">
              <input className="input py-2" placeholder="What you answered" value={chosen} maxLength={300} onChange={(e) => setChosen(e.target.value)} />
              <input className="input py-2" placeholder="Correct answer (if known)" value={correct} maxLength={300} onChange={(e) => setCorrect(e.target.value)} />
            </div>
          </>
        )}
      </div>

      {error && <p className="mt-3 shrink-0 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}
      <button className="btn btn-primary mt-3 min-h-12 w-full shrink-0" disabled={!ready || pending} onClick={submit}>
        {mode === "wrong" ? "Find out why" : "Start studying"}
      </button>

      {pending && (
        <Busy
          title={mode === "wrong" ? "Looking at your question…" : "Reading your page…"}
          hints={["Finding the key ideas…", "Writing questions to check you understand…", "This takes about 10–20 seconds."]}
        />
      )}
    </div>
  );
}
