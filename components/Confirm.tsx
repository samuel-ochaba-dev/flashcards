"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { DialogFooter, IconTile, dialogClass } from "./Dialog";
import { AlertIcon, TrashIcon } from "./icons";

type Ask = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string | null; // null: a notice with just one button
  danger?: boolean;
};

const ConfirmContext = createContext<(ask: Ask) => Promise<boolean>>(async () => false);

// Styled replacement for the browser's confirm()/alert(): `if (await confirm({...}))`.
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [ask, setAsk] = useState<(Ask & { resolve: (ok: boolean) => void }) | null>(null);
  const confirm = useCallback((a: Ask) => new Promise<boolean>((resolve) => setAsk({ ...a, resolve })), []);
  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {ask && (
        <ConfirmDialog
          ask={ask}
          onDone={(ok) => {
            ask.resolve(ok);
            setAsk(null);
          }}
        />
      )}
    </ConfirmContext.Provider>
  );
}

function ConfirmDialog({ ask, onDone }: { ask: Ask; onDone: (ok: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const answer = useRef(false);
  useEffect(() => ref.current?.showModal(), []);
  const close = (ok: boolean) => {
    answer.current = ok;
    ref.current?.close();
  };
  const cancelLabel = ask.cancelLabel === undefined ? "Cancel" : ask.cancelLabel;

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-label={ask.title}
      onClose={() => onDone(answer.current)}
      onClick={(e) => e.target === ref.current && close(false)}
      className={dialogClass()}
    >
      <div className="flex gap-4 px-6 pt-6 pb-6">
        <IconTile tone={ask.danger ? "again" : "slate"}>{ask.danger ? <TrashIcon /> : <AlertIcon />}</IconTile>
        <div className="min-w-0 pt-1">
          <h2 className="font-display text-[21px] leading-tight font-medium tracking-[-0.015em]">{ask.title}</h2>
          {ask.message && <p className="mt-1.5 text-sm leading-relaxed text-muted">{ask.message}</p>}
        </div>
      </div>
      <DialogFooter className="justify-end">
        {cancelLabel && (
          <button className="btn btn-ghost min-h-11 px-4" onClick={() => close(false)}>
            {cancelLabel}
          </button>
        )}
        <button
          autoFocus
          className={`btn min-h-11 px-5 ${ask.danger ? "bg-again text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.15)] hover:opacity-90 dark:text-[#1a0f0e]" : "btn-primary"}`}
          onClick={() => close(true)}
        >
          {ask.confirmLabel ?? "OK"}
        </button>
      </DialogFooter>
    </dialog>
  );
}
