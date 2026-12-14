"use client";

import { useEffect, useRef, useState } from "react";
import { CopyIcon, XIcon } from "./icons";

// A deck as JSON, with a Copy button (works on every browser because the copy happens right on the tap).
export default function ExportDialog({ title, text, onClose }: { title: string; text: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  useEffect(() => ref.current?.showModal(), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied("yes");
      setTimeout(() => setCopied(null), 2000);
    } catch {
      areaRef.current?.select(); // clipboard blocked: select it so it can be copied by hand
      setCopied("no");
    }
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className="m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-3xl bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-neutral-950/40 dark:bg-neutral-900 dark:text-neutral-100"
    >
      <div className="flex h-[min(36rem,80dvh)] flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">Export</h2>
            <p className="truncate text-sm text-neutral-500">{title}</p>
          </div>
          <button className="btn-icon -mr-2" aria-label="Close" onClick={() => ref.current?.close()}>
            <XIcon />
          </button>
        </div>
        <textarea
          ref={areaRef}
          readOnly
          className="input min-h-0 flex-1 resize-none font-mono text-sm"
          value={text}
          onFocus={(e) => e.target.select()}
        />
        <p className="text-xs text-neutral-500">
          {copied === "no" ? "Couldn't copy automatically: it's selected, copy it by hand." : "Paste it into New deck → Paste JSON to import it again."}
        </p>
        <button className="btn btn-primary" onClick={copy}>
          <CopyIcon /> {copied === "yes" ? "Copied!" : "Copy JSON"}
        </button>
      </div>
    </dialog>
  );
}
