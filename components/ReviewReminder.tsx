"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getDue, remindCard, reviewCard, type DueCard } from "@/app/reminder-actions";
import { alertUser, unlockAudio } from "@/lib/alarm";
import { SCHEDULED_EVENT, formatUntil, type Rating } from "@/lib/schedule";
import FitText from "./FitText";
import RatingBar from "./RatingBar";
import RemindDialog from "./RemindDialog";
import { XIcon } from "./icons";

// Mounted on every page while logged in. Pops up cards the moment they're due, with a chime (and a buzz on Android phones):
// a timer fires at the exact next due time, the service worker pings us when a reminder push arrives,
// plus a light check every minute and whenever the app comes back to the front.
// Also registers the service worker and opens the popup when a notification is tapped.
export default function ReviewReminder() {
  const [queue, setQueue] = useState<DueCard[] | null>(null);
  // Reminders closed with ✕ ("card id @ due time"): not shown again this visit. A card that's been
  // rescheduled since (e.g. rated Again) has a new due time, so its next reminder still pops up.
  const dismissed = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const busy = useRef(false);
  const rerun = useRef(false);

  // `exact`: triggered by the due-time timer or a push, so run even if the tab is in the background
  // (the popup and alarm are then waiting when you switch back).
  const check = useCallback(async ({ force = false, exact = false } = {}) => {
    if (!exact && document.visibilityState !== "visible") return;
    if (busy.current) {
      rerun.current = true; // something changed mid-check: look again when this one finishes
      return;
    }
    busy.current = true;
    try {
      const { due, nextDueAt } = await getDue();
      clearTimeout(timer.current);
      if (nextDueAt) {
        const ms = new Date(nextDueAt).getTime() - Date.now() + 300;
        if (ms < 2 ** 31 - 1) timer.current = setTimeout(() => check({ exact: true }), Math.max(ms, 1000));
      }
      const fresh = force ? due : due.filter((c) => !dismissed.current.has(`${c.id}@${c.dueAt}`));
      // Don't stack on top of another popup (e.g. while adding a card); the next check will try again.
      if (fresh.length && !document.querySelector("dialog[open]")) {
        setQueue(fresh);
        alertUser();
      }
    } catch {
      // offline or logged out: try again on the next check
    } finally {
      busy.current = false;
      if (rerun.current) {
        rerun.current = false;
        check({ exact: true });
      }
    }
  }, []);

  useEffect(() => {
    const stopUnlock = unlockAudio();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === "open-review") check({ force: true, exact: true });
      else if (e.data?.type === "push" && e.data.kind === "flashcards-due") check({ force: true, exact: true });
      else if (e.data?.type === "push") alertUser(); // e.g. "Send a test": you hear/feel what a reminder is like
    };
    navigator.serviceWorker?.addEventListener("message", onMessage);

    const params = new URLSearchParams(window.location.search);
    if (params.has("review")) {
      window.history.replaceState(null, "", window.location.pathname); // tidy the URL
      check({ force: true });
    } else {
      check();
    }

    const interval = setInterval(() => check(), 60_000);
    const onVisible = () => check();
    document.addEventListener("visibilitychange", onVisible);
    const onScheduled = () => check({ exact: true }); // a card was just rated: re-time the popup now
    window.addEventListener(SCHEDULED_EVENT, onScheduled);
    return () => {
      stopUnlock();
      clearInterval(interval);
      clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(SCHEDULED_EVENT, onScheduled);
      navigator.serviceWorker?.removeEventListener("message", onMessage);
    };
  }, [check]);

  if (!queue?.length) return null;
  return (
    <ReviewDialog
      cards={queue}
      onClose={(skipped) => {
        skipped.forEach((key) => dismissed.current.add(key)); // closed without answering: don't pop them again this visit
        setQueue(null);
        check();
      }}
    />
  );
}

function ReviewDialog({ cards, onClose }: { cards: DueCard[]; onClose: (skipped: string[]) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [remind, setRemind] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const answered = useRef(new Set<string>()); // rated or rescheduled: these may pop up again when next due
  const card = cards[i];

  useEffect(() => {
    ref.current?.showModal();
    ref.current?.focus(); // no focus ring on the close button; Space still flips
  }, []);

  const next = (message: string) => {
    answered.current.add(card.id);
    setNote(message);
    if (i + 1 < cards.length) {
      setI(i + 1);
      setFlipped(false);
    } else {
      setTimeout(() => ref.current?.close(), 700);
    }
  };

  const rate = async (rating: Rating) => {
    setBusy(true);
    const r = await reviewCard(card.id, rating);
    setBusy(false);
    next("error" in r ? r.error : `✓ Back ${formatUntil(r.dueAt)}`);
  };

  const remindAt = async (when: Date) => {
    setBusy(true);
    const r = await remindCard(card.id, when.toISOString());
    setBusy(false);
    next("error" in r ? r.error : `⏰ Reminder set ${formatUntil(r.dueAt)}`);
  };

  // Keyboard: Space flips, 1/2/3 rate once flipped.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (remind || busy || (e.target as HTMLElement).closest("input, textarea")) return;
      if (e.key === " ") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && ["1", "2", "3"].includes(e.key)) {
        rate((["again", "good", "easy"] as const)[Number(e.key) - 1]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const face = "flip-face card flex h-full min-h-0 flex-col px-5 pt-4 pb-5 text-center";

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      onClose={() => onClose(cards.slice(i).filter((c) => !answered.current.has(c.id)).map((c) => `${c.id}@${c.dueAt}`))}
      className="m-auto w-[calc(100%-1.5rem)] max-w-md rounded-3xl bg-neutral-50 p-0 outline-none text-neutral-900 shadow-2xl backdrop:bg-neutral-950/50 backdrop:backdrop-blur-[2px] dark:bg-neutral-950 dark:text-neutral-100"
    >
      <div className="flex h-[min(34rem,calc(100dvh-2rem))] flex-col gap-3 p-4">
        <div className="flex shrink-0 items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-semibold">Time to review</h2>
            <p className="truncate text-sm text-neutral-500">
              {card.deckTitle} · {i + 1} of {cards.length}
            </p>
          </div>
          <button className="btn-icon -mr-1" aria-label="Close" onClick={() => ref.current?.close()}>
            <XIcon />
          </button>
        </div>

        <div className="flip min-h-0 flex-1 cursor-pointer select-none" onClick={() => setFlipped((f) => !f)} role="button">
          <div key={card.id} className={`flip-inner h-full ${flipped ? "flipped" : ""}`}>
            <div className={face}>
              <span className="shrink-0 text-xs font-semibold tracking-widest text-neutral-400 uppercase">Question</span>
              <FitText text={card.prompt} className="font-medium" />
            </div>
            <div className={`${face} flip-back`}>
              <span className="shrink-0 text-xs font-semibold tracking-widest text-indigo-500 uppercase">Answer</span>
              <FitText text={card.answer} className="font-bold" />
            </div>
          </div>
        </div>

        <div className="shrink-0">
          {flipped ? (
            <RatingBar interval={card.interval} busy={busy} onRate={rate} onRemind={() => setRemind(true)} />
          ) : (
            <button className="btn btn-primary min-h-13 w-full" onClick={() => setFlipped(true)}>
              Show answer
            </button>
          )}
          {note && <p className="mt-2 text-center text-xs text-neutral-500">{note}</p>}
        </div>
      </div>
      {remind && <RemindDialog onPick={remindAt} onClose={() => setRemind(false)} />}
    </dialog>
  );
}
