"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getDue, remindCard, reviewCard, type DueCard } from "@/app/reminder-actions";
import { alertUser, unlockAudio } from "@/lib/alarm";
import { REVIEW_EVENT, SCHEDULED_EVENT, formatInterval, formatUntil, nextDelayMinutes, type Rating } from "@/lib/schedule";
import { useSaveQueue } from "@/lib/useSaveQueue";
import { accentFor } from "@/lib/accent";
import { DialogHeader, dialogClass } from "./Dialog";
import FlipCard from "./FlipCard";
import RatingBar from "./RatingBar";
import RemindDialog from "./RemindDialog";
import { BellIcon } from "./icons";

// Mounted on every page while logged in. Pops up cards the moment they're due, with a chime (and a buzz on Android phones):
// a timer fires at the exact next due time, the service worker pings us when a reminder push arrives,
// plus a light check every minute and whenever the app comes back to the front.
// Also registers the service worker and opens the popup when a notification is tapped.
export default function ReviewReminder() {
  const router = useRouter();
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
    // Cards were just rated: re-time the popup. Waits a moment so a run of quick ratings costs one check,
    // and the check doesn't hold up the next save (the browser sends server actions one at a time).
    let settle: ReturnType<typeof setTimeout> | undefined;
    const onScheduled = () => {
      clearTimeout(settle);
      settle = setTimeout(() => check({ exact: true }), 1500);
    };
    window.addEventListener(SCHEDULED_EVENT, onScheduled);
    const onReview = () => check({ force: true, exact: true }); // "Review now" on the dashboard
    window.addEventListener(REVIEW_EVENT, onReview);
    return () => {
      stopUnlock();
      clearInterval(interval);
      clearTimeout(timer.current);
      clearTimeout(settle);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(SCHEDULED_EVENT, onScheduled);
      window.removeEventListener(REVIEW_EVENT, onReview);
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
        router.refresh(); // dashboard counts (due / learned) catch up
      }}
    />
  );
}

function ReviewDialog({ cards, onClose }: { cards: DueCard[]; onClose: (skipped: string[]) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [remind, setRemind] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const answered = useRef(new Set<string>()); // rated or rescheduled: these may pop up again when next due
  const card = cards[i];
  const save = useSaveQueue((message) => setNote(message));

  useEffect(() => {
    ref.current?.showModal();
    ref.current?.focus(); // no focus ring on the close button; Space still flips
  }, []);

  // Moves on at once; the save runs in the background.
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

  const rate = (rating: Rating) => {
    const id = card.id;
    save(() => reviewCard(id, rating));
    next(`✓ Back in ${formatInterval(nextDelayMinutes(card.interval, rating))}`);
  };

  const remindAt = (when: Date) => {
    const id = card.id;
    save(() => remindCard(id, when.toISOString()));
    next(`Reminder set ${formatUntil(when.toISOString())}`);
  };

  // Keyboard: Space flips, 1/2/3 rate once flipped.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (remind || (e.target as HTMLElement).closest("input, textarea")) return;
      if (e.key === " ") {
        e.preventDefault();
        if (!e.repeat) setFlipped((f) => !f);
      } else if (flipped && !e.repeat && ["1", "2", "3"].includes(e.key)) {
        rate((["again", "good", "easy"] as const)[Number(e.key) - 1]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      onClose={() => onClose(cards.slice(i).filter((c) => !answered.current.has(c.id)).map((c) => `${c.id}@${c.dueAt}`))}
      className={`${dialogClass("max-w-md")} bg-canvas outline-none`}
    >
      <div className="flex h-[min(36rem,calc(100dvh-3rem))] flex-col">
        <div className="border-b border-line bg-surface">
          <DialogHeader
            icon={<BellIcon />}
            tone="amber"
            title="Time to review"
            subtitle={
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: accentFor(card.deckId) }} />
                <span className="truncate">{card.deckTitle}</span>
                <span className="shrink-0">· {i + 1} of {cards.length}</span>
              </span>
            }
            onClose={() => ref.current?.close()}
          />
          {cards.length > 1 && (
            <div className="-mt-1 flex gap-1 px-5 pb-3.5" aria-hidden>
              {cards.map((c, n) => (
                <span key={c.id} className={`h-1 flex-1 rounded-full ${n < i ? "bg-brand-500" : n === i ? "bg-brand-300 dark:bg-brand-700" : "bg-ink/10"}`} />
              ))}
            </div>
          )}
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col p-4 pb-0">
          {note && (
            <div className="pointer-events-none absolute inset-x-0 top-2.5 z-10 flex justify-center">
              <span role="status" className="chip h-8 bg-ink px-3.5 text-[13px] text-canvas shadow-lg">
                {note}
              </span>
            </div>
          )}
          <FlipCard
            cardKey={card.id}
            prompt={card.prompt}
            answer={card.answer}
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
            accent={accentFor(card.deckId)}
          />
        </div>

        <div className="shrink-0 p-4">
          {flipped ? (
            <RatingBar
              interval={card.interval}
              onRate={rate}
              onRemindIn={(minutes) => remindAt(new Date(Date.now() + minutes * 60_000))}
              onRemind={() => setRemind(true)}
            />
          ) : (
            <button className="btn btn-primary min-h-13 w-full" onClick={() => setFlipped(true)}>
              Show answer
            </button>
          )}
        </div>
      </div>
      {remind && <RemindDialog onPick={remindAt} onClose={() => setRemind(false)} />}
    </dialog>
  );
}
