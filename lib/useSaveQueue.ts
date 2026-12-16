"use client";

import { useCallback, useEffect, useRef } from "react";
import { SCHEDULED_EVENT } from "./schedule";

type Result = { error: string } | object;

// Saves card ratings/reminders in the background, in order, so studying never waits on the network.
// Failures are reported through onError, not retried: a rating that did reach the server must not count twice.
// When everything is saved, the due-card popup is told to re-time itself.
export function useSaveQueue(onError: (message: string) => void) {
  const chain = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onErrorRef.current = onError;
  });

  // Closing the tab while a save is still on its way: ask first.
  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (pending.current > 0) e.preventDefault();
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, []);

  return useCallback((job: () => Promise<Result>) => {
    pending.current++;
    chain.current = chain.current
      .then(job)
      .then(
        (r) => {
          if (r && "error" in r) onErrorRef.current(r.error);
        },
        () => onErrorRef.current("Couldn't save. Check your connection."),
      )
      .finally(() => {
        if (--pending.current === 0) window.dispatchEvent(new Event(SCHEDULED_EVENT));
      });
  }, []);
}
