"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addCard } from "@/app/actions";
import CardDialog from "./CardDialog";
import { PlusIcon } from "./icons";

// "+" button that opens the card popup and saves each card straight to the deck.
export default function AddCardButton({
  deckId,
  deckTitle,
  variant = "icon",
}: {
  deckId: string;
  deckTitle: string;
  variant?: "icon" | "primary";
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <>
      {variant === "icon" ? (
        <button className="btn-icon" aria-label="Add card" title="Add card" onClick={() => setOpen(true)}>
          <PlusIcon />
        </button>
      ) : (
        <button className="btn btn-primary" onClick={() => setOpen(true)}>
          <PlusIcon /> Add card
        </button>
      )}
      {open && (
        <CardDialog
          heading={`Add to ${deckTitle}`}
          isNew
          onSubmit={async (fields) => {
            const error = await addCard(deckId, fields);
            if (!error) router.refresh();
            return error;
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
