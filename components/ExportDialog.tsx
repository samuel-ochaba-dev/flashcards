"use client";

import { useEffect, useRef, useState } from "react";
import { DialogFooter, DialogHeader, dialogClass } from "./Dialog";
import { CheckIcon, CodeIcon, CopyIcon } from "./icons";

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
      className={dialogClass("max-w-lg")}
    >
      <div className="flex h-[min(36rem,85dvh)] flex-col">
        <DialogHeader icon={<CodeIcon />} title="Export deck" subtitle={title} onClose={() => ref.current?.close()} />
        <div className="flex min-h-0 flex-1 flex-col px-6 pb-6">
          <CodeBox label="deck.json">
            <textarea
              ref={areaRef}
              readOnly
              className="code-area"
              value={text}
              onFocus={(e) => e.target.select()}
            />
          </CodeBox>
        </div>
        <DialogFooter>
          <p className="min-w-0 flex-1 text-[12.5px] text-muted">
            {copied === "no" ? "Couldn't copy automatically: it's selected, copy it by hand." : "Import it again with New deck → Paste JSON."}
          </p>
          <button className="btn btn-primary min-h-11 shrink-0 px-4" onClick={copy}>
            {copied === "yes" ? <CheckIcon /> : <CopyIcon />} {copied === "yes" ? "Copied" : "Copy JSON"}
          </button>
        </DialogFooter>
      </div>
    </dialog>
  );
}

// Ink "editor" panel around a code textarea, with a file name and optional actions in its title bar.
export function CodeBox({ label, actions, children }: { label: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[18px] bg-[#161513] ring-1 ring-black/10 shadow-[var(--shadow-raised)] dark:bg-[#0b0b0a] dark:ring-white/10">
      <div className="flex h-10 shrink-0 items-center gap-2.5 border-b border-white/[0.07] px-4">
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#ec8a4f]" />
        <span className="min-w-0 flex-1 truncate font-mono text-[11.5px] tracking-wide text-white/45">{label}</span>
        {actions}
      </div>
      {children}
    </div>
  );
}
