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
        <span className="grid h-14 w-14 place-items-center rounded-full bg-again-soft text-2xl text-again">
          <AlertIcon />
        </span>
      }
      title="Something went wrong"
      text="We couldn't load this. Check your connection and try again."
    >
      <button className="btn btn-primary rounded-full" onClick={() => retry()}>
        Try again
      </button>
      <Link href="/" className="btn btn-secondary rounded-full">
        Go to your decks
      </Link>
    </StatusScreen>
  );
}
