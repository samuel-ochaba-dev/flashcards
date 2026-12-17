"use client";

import { useEffect, useState } from "react";
import { logout } from "@/app/actions";

// Avatar with the nickname's initial; opens a small menu with who's signed in and "Log out".
export default function AccountMenu({ name }: { name: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="relative">
      <button
        className="grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-surface font-display text-[17px] font-medium text-ink shadow-[0_0_0_1px_var(--line-strong),var(--shadow-xs)] transition-[background-color,transform] duration-150 hover:bg-surface-2 active:scale-95"
        aria-label="Account"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {name.charAt(0).toUpperCase()}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div role="menu" className="menu absolute right-0 z-20 mt-2 w-60">
            <div className="px-3 pt-2 pb-3">
              <p className="eyebrow">Signed in as</p>
              <p className="mt-0.5 truncate font-display text-lg font-medium">{name}</p>
            </div>
            <div className="mx-1.5 h-px bg-line" />
            <form action={logout} className="pt-1.5">
              <button role="menuitem" className="menu-item">
                <svg viewBox="0 0 24 24" className="h-[1.15em] w-[1.15em] text-muted" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                </svg>
                Log out
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
