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
      <div className="flex gap-4 px-5 pt-5 pb-5">
        <IconTile tone={ask.danger ? "rose" : "brand"}>{ask.danger ? <TrashIcon /> : <AlertIcon />}</IconTile>
        <div className="min-w-0 pt-0.5">
          <h2 className="text-[17px] leading-tight font-bold">{ask.title}</h2>
          {ask.message && <p className="mt-1.5 text-sm text-muted">{ask.message}</p>}
        </div>
      </div>
      <DialogFooter className="justify-end">
        {cancelLabel && (
          <button className="btn btn-secondary min-h-11 px-4" onClick={() => close(false)}>
            {cancelLabel}
          </button>
        )}
        <button
          autoFocus
          className={`btn min-h-11 px-4 ${ask.danger ? "bg-rose-600 text-white shadow-[0_4px_12px_-4px_rgb(225_29_72/0.55)] hover:bg-rose-700" : "btn-primary"}`}
          onClick={() => close(true)}
        >
          {ask.confirmLabel ?? "OK"}
        </button>
      </DialogFooter>
    </dialog>
  );
}
