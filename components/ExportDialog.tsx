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
        <div className="flex min-h-0 flex-1 flex-col px-5 pb-5">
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
          <p className="min-w-0 flex-1 text-xs text-muted">
            {copied === "no" ? "Couldn't copy automatically: it's selected, copy it by hand." : "Import it again with New deck → Paste JSON."}
          </p>
          <button className="btn btn-primary min-h-11 shrink-0 px-4" onClick={copy}>
            {copied === "yes" ? <CheckIcon /> : <CopyIcon />} {copied === "yes" ? "Copied!" : "Copy JSON"}
          </button>
        </DialogFooter>
      </div>
    </dialog>
  );
}

// Dark "editor" frame around a code textarea, with a file name and optional actions in its title bar.
export function CodeBox({ label, actions, children }: { label: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-[#11131a] ring-1 ring-black/5 shadow-[0_8px_24px_-12px_rgb(16_24_40/0.45)] dark:ring-white/10">
      <div className="flex h-10 shrink-0 items-center gap-3 border-b border-white/8 px-3.5">
        <span aria-hidden className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        </span>
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-white/50">{label}</span>
        {actions}
      </div>
      {children}
    </div>
  );
}
