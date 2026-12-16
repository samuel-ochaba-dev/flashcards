"use client";

import { useEffect, useRef, useState } from "react";
import { DialogFooter, DialogHeader, dialogClass } from "./Dialog";
import { ClockIcon } from "./icons";

function at(hours: number, minutes = 0, addDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + addDays);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

// datetime-local wants "YYYY-MM-DDTHH:mm" in local time
function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// "Today 14:32" / "Tue 08:00" / "21 Dec, 08:00"
function preview(d: Date) {
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
  if (days === 0) return `Today ${time}`;
  if (days === 1) return `Tomorrow ${time}`;
  if (days < 7) return `${d.toLocaleDateString([], { weekday: "short" })} ${time}`;
  return `${d.toLocaleDateString([], { day: "numeric", month: "short" })}, ${time}`;
}

// "Remind me…": quick choices or an exact date and time.
export default function RemindDialog({ onPick, onClose }: { onPick: (when: Date) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [custom, setCustom] = useState(() => toLocalInput(new Date(Date.now() + 60 * 60_000)));
  useEffect(() => ref.current?.showModal(), []);

  const presets: [string, () => Date][] = [
    ["In 10 minutes", () => new Date(Date.now() + 10 * 60_000)],
    ["In 30 minutes", () => new Date(Date.now() + 30 * 60_000)],
    ["In 1 hour", () => new Date(Date.now() + 60 * 60_000)],
    ["In 4 hours", () => new Date(Date.now() + 4 * 60 * 60_000)],
    ["In 12 hours", () => new Date(Date.now() + 12 * 60 * 60_000)],
    ["Tonight", () => (new Date().getHours() < 20 ? at(20) : at(20, 0, 1))],
    ["Tomorrow morning", () => at(8, 0, 1)],
    ["In 1 week", () => new Date(Date.now() + 7 * 24 * 60 * 60_000)],
  ];
  const pick = (d: Date) => {
    onPick(d);
    ref.current?.close();
  };
  const customDate = new Date(custom);
  const customOk = !Number.isNaN(customDate.getTime()) && customDate.getTime() > Date.now();

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className={dialogClass()}
    >
      <DialogHeader icon={<ClockIcon />} title="Remind me" subtitle="Bring this card back at…" onClose={() => ref.current?.close()} />
      <div className="grid max-h-[55dvh] grid-cols-2 gap-2 overflow-y-auto px-5 pb-5">
        {presets.map(([label, when]) => (
          <button
            key={label}
            className="flex min-h-14 cursor-pointer flex-col items-start justify-center rounded-xl bg-surface px-3.5 py-2 text-left ring-1 ring-line transition outline-none hover:bg-brand-50/60 hover:ring-brand-300 focus-visible:ring-4 focus-visible:ring-brand-500/25 active:scale-[0.98] dark:hover:bg-brand-500/10 dark:hover:ring-brand-500/40"
            onClick={() => pick(when())}
          >
            <span className="text-sm font-semibold">{label}</span>
            <span className="text-xs text-muted tabular-nums">{preview(when())}</span>
          </button>
        ))}
      </div>
      <DialogFooter>
        <input
          type="datetime-local"
          aria-label="Exact date and time"
          className="input min-h-11 min-w-0 flex-1 py-2 text-sm"
          value={custom}
          min={toLocalInput(new Date())}
          onChange={(e) => setCustom(e.target.value)}
        />
        <button className="btn btn-primary min-h-11 px-4" disabled={!customOk} onClick={() => pick(customDate)}>
          Set
        </button>
      </DialogFooter>
    </dialog>
  );
}
