"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addCourse } from "@/app/study-actions";
import { buildUpload } from "@/lib/upload";
import { DialogFooter, DialogHeader, dialogClass } from "./Dialog";
import { Busy, PhotoPicker } from "./Capture";
import { BookIcon, PlusIcon } from "./icons";

// "Add a course" (university / anything else): a name, and optionally photos of the course outline.
export default function AddCourseButton({ big = false }: { big?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={`btn btn-primary ${big ? "min-h-11 px-5" : "min-h-10 px-3 text-sm"}`} onClick={() => setOpen(true)}>
        <PlusIcon /> {big ? "Add a course" : "Course"}
      </button>
      {open && <AddCourseDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function AddCourseDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => ref.current?.showModal(), []);

  const save = () =>
    start(async () => {
      setError(null);
      const r = await addCourse({ title, upload: await buildUpload({ photos }) });
      if ("error" in r) return setError(r.error);
      ref.current?.close();
      router.push(`/learn/${r.id}`);
    });

  return (
    <dialog ref={ref} onClose={onClose} className={dialogClass("max-w-md")}>
      <DialogHeader icon={<BookIcon />} title="Add a course" subtitle="The tutor splits it into topics for you" onClose={() => ref.current?.close()} />
      <div className="flex flex-col gap-3 px-5 pb-5">
        <label className="block">
          <span className="label">Course name</span>
          <input className="input" placeholder="e.g. CSC 101 Introduction to Computing" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <div>
          <span className="label">Course outline (optional, up to 3 photos)</span>
          <div className="flex h-36">
            <PhotoPicker files={photos} onChange={setPhotos} max={3} compact />
          </div>
        </div>
        {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}
      </div>
      <DialogFooter className="justify-end">
        <button className="btn btn-ghost min-h-11" onClick={() => ref.current?.close()}>
          Cancel
        </button>
        <button className="btn btn-primary min-h-11 px-5" disabled={pending || (!title.trim() && !photos.length)} onClick={save}>
          Add course
        </button>
      </DialogFooter>
      {pending && <Busy title="Setting up your course…" hints={["Working out the topics…", "Putting them in teaching order…"]} />}
    </dialog>
  );
}
