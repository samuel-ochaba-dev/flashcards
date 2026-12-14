"use client"; // error screens must be client components

import { useEffect } from "react";
import Link from "next/link";
import StatusScreen from "@/components/StatusScreen";
import { AlertIcon } from "@/components/icons";

export default function ErrorScreen({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <StatusScreen
      emblem={
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-rose-50 text-3xl text-rose-600 ring-1 ring-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/25">
          <AlertIcon />
        </span>
      }
      title="Something went wrong"
      text="We couldn't load this. Check your connection and try again."
    >
      <button className="btn btn-primary" onClick={() => retry()}>
        Try again
      </button>
      <Link href="/" className="btn btn-secondary">
        Go to your decks
      </Link>
    </StatusScreen>
  );
}
