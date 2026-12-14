"use client";

import { useEffect, useMemo, useRef } from "react";
import { MAX_PDF_BYTES } from "@/lib/upload";
import { CameraIcon, FileIcon, PlusIcon, SparkIcon, XIcon } from "./icons";

// Photos of a page: take one with the camera or pick from the gallery; thumbnails with remove.
export function PhotoPicker({ files, onChange, max = 6, compact = false }: { files: File[]; onChange: (f: File[]) => void; max?: number; compact?: boolean }) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  const add = (list: FileList | null) => {
    if (!list) return;
    const picked = [...list].filter((f) => f.type.startsWith("image/"));
    onChange([...files, ...picked].slice(0, max));
  };
  const inputs = (
    <>
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => (add(e.target.files), (e.target.value = ""))} />
      <input ref={gallery} type="file" accept="image/*" multiple className="hidden" onChange={(e) => (add(e.target.files), (e.target.value = ""))} />
    </>
  );

  if (!files.length) {
    return (
      <div className={`flex min-h-0 flex-1 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line bg-surface/60 p-4 text-center ${compact ? "min-h-28" : ""}`}>
        {inputs}
        {!compact && (
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-2xl text-brand-600 ring-1 ring-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/25">
            <CameraIcon />
          </span>
        )}
        {!compact && <p className="max-w-xs text-sm text-muted">A textbook page, your notes, past questions. Up to {max} photos; keep the text sharp and flat.</p>}
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" className="btn btn-primary min-h-11" onClick={() => camera.current?.click()}>
            <CameraIcon /> Take a photo
          </button>
          <button type="button" className="btn btn-secondary min-h-11" onClick={() => gallery.current?.click()}>
            Choose photos
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {inputs}
      <ul className="grid min-h-0 flex-1 auto-rows-fr grid-cols-3 gap-2" style={{ gridTemplateRows: `repeat(${files.length > 3 ? 2 : 1}, minmax(0, 1fr))` }}>
        {urls.map((u, i) => (
          <li key={u} className="relative min-h-0 overflow-hidden rounded-xl bg-surface-2 ring-1 ring-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
            <button
              type="button"
              aria-label={`Remove photo ${i + 1}`}
              onClick={() => onChange(files.filter((_, k) => k !== i))}
              className="absolute top-1.5 right-1.5 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white backdrop-blur"
            >
              <XIcon />
            </button>
          </li>
        ))}
        {files.length < max && (
          <li className="flex min-h-0 flex-col gap-1.5">
            <button type="button" onClick={() => camera.current?.click()} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold text-brand-700 border-2 border-dashed border-brand-200 hover:bg-brand-50 dark:text-brand-200 dark:border-brand-500/40 dark:hover:bg-brand-500/10">
              <CameraIcon /> Camera
            </button>
            <button type="button" onClick={() => gallery.current?.click()} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold text-muted ring-1 ring-line hover:bg-surface-2">
              <PlusIcon /> Gallery
            </button>
          </li>
        )}
      </ul>
      <p className="mt-2 shrink-0 text-xs text-muted">
        {files.length} of {max} photos
      </p>
    </div>
  );
}

// One PDF (handouts, slides, past papers), up to 3 MB.
export function PdfPicker({ file, onChange, onError }: { file: File | null; onChange: (f: File | null) => void; onError: (m: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line bg-surface/60 p-4 text-center">
      <input
        ref={input}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          e.target.value = "";
          if (f && f.size > MAX_PDF_BYTES) return onError("That PDF is over 3 MB. Send just the pages you need, or take photos of them.");
          onChange(f);
        }}
      />
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-2xl text-brand-600 ring-1 ring-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:ring-brand-500/25">
        <FileIcon />
      </span>
      {file ? (
        <>
          <p className="max-w-full truncate font-semibold">{file.name}</p>
          <p className="text-sm text-muted">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
          <button type="button" className="btn btn-secondary min-h-10" onClick={() => onChange(null)}>
            Choose a different file
          </button>
        </>
      ) : (
        <>
          <p className="max-w-xs text-sm text-muted">Lecture slides, a handout or a course material PDF, up to 3 MB. Big books: send only the chapter you&apos;re on.</p>
          <button type="button" className="btn btn-primary min-h-11" onClick={() => input.current?.click()}>
            Choose a PDF
          </button>
        </>
      )}
    </div>
  );
}

// Full-screen "the AI is working" overlay, with a few rotating hints.
export function Busy({ title, hints }: { title: string; hints: string[] }) {
  return (
    <div role="status" className="fixed inset-0 z-50 grid place-items-center bg-canvas/85 p-6 backdrop-blur-sm">
      <div className="card flex w-full max-w-sm flex-col items-center px-6 py-8 text-center">
        <span className="grid h-14 w-14 animate-pulse place-items-center rounded-2xl bg-brand-600 text-2xl text-white shadow-lg">
          <SparkIcon />
        </span>
        <p className="mt-4 text-lg font-bold">{title}</p>
        <Hints hints={hints} />
      </div>
    </div>
  );
}

function Hints({ hints }: { hints: string[] }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    let i = 0;
    const t = setInterval(() => {
      i = (i + 1) % hints.length;
      if (ref.current) ref.current.textContent = hints[i];
    }, 3500);
    return () => clearInterval(t);
  }, [hints]);
  return (
    <p ref={ref} className="mt-1 min-h-10 text-sm text-muted">
      {hints[0]}
    </p>
  );
}
