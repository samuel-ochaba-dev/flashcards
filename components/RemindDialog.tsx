"use client";

import { useEffect, useRef, useState } from "react";
import { XIcon } from "./icons";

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

// "Remind me…": quick choices or an exact date and time.
export default function RemindDialog({ onPick, onClose }: { onPick: (when: Date) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [custom, setCustom] = useState(() => toLocalInput(new Date(Date.now() + 60 * 60_000)));
  useEffect(() => ref.current?.showModal(), []);

  const presets: [string, () => Date][] = [
    ["In 10 minutes", () => new Date(Date.now() + 10 * 60_000)],
    ["In 1 hour", () => new Date(Date.now() + 60 * 60_000)],
    ["In 3 hours", () => new Date(Date.now() + 3 * 60 * 60_000)],
    ["Tonight 20:00", () => (new Date().getHours() < 20 ? at(20) : at(20, 0, 1))],
    ["Tomorrow 08:00", () => at(8, 0, 1)],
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
      className="m-auto w-[calc(100%-1.5rem)] max-w-sm rounded-3xl bg-white p-0 text-neutral-900 shadow-2xl backdrop:bg-neutral-950/40 dark:bg-neutral-900 dark:text-neutral-100"
    >
      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Remind me…</h2>
          <button className="btn-icon -mr-2" aria-label="Close" onClick={() => ref.current?.close()}>
            <XIcon />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {presets.map(([label, when]) => (
            <button key={label} className="btn btn-secondary min-h-11 px-3 text-sm" onClick={() => pick(when())}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="datetime-local"
            aria-label="Exact date and time"
            className="input min-w-0 flex-1"
            value={custom}
            min={toLocalInput(new Date())}
            onChange={(e) => setCustom(e.target.value)}
          />
          <button className="btn btn-primary px-4" disabled={!customOk} onClick={() => pick(customDate)}>
            Set
          </button>
        </div>
      </div>
    </dialog>
  );
}
