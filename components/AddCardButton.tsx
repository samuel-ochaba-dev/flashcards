"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { addCard } from "@/app/actions";
import CardDialog, { type CardFields, type FailedCard } from "./CardDialog";
import { PlusIcon } from "./icons";

// "+" button that opens the card popup. Each card is saved in the background, in order, so adding
// the next one never waits on the network. The page refreshes once, after the popup is closed
// and every save is done. A card that fails to save comes back in the popup with the reason.
export default function AddCardButton({
  deckId,
  deckTitle,
  variant = "icon",
}: {
  deckId: string;
  deckTitle: string;
  variant?: "icon" | "primary";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState<FailedCard | null>(null);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const saving = useRef(0);
  const saved = useRef(0); // saved since the last refresh
  const isOpen = useRef(false);

  // Closing the tab while a card is still on its way: ask first.
  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (saving.current > 0) e.preventDefault();
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, []);

  const refreshWhenIdle = () => {
    if (saving.current > 0 || isOpen.current || saved.current === 0) return;
    saved.current = 0;
    router.refresh(); // card counts / the study list catch up, once
  };

  const show = (value: boolean) => {
    isOpen.current = value;
    setOpen(value);
    if (!value) {
      setFailed(null);
      refreshWhenIdle();
    }
  };

  const submit = (fields: CardFields) => {
    setFailed(null);
    saving.current++;
    chain.current = chain.current.then(async () => {
      let error: string | null;
      try {
        error = await addCard(deckId, fields);
      } catch {
        error = "Check your connection and try again.";
      }
      saving.current--;
      if (error) {
        const question = fields.prompt.length > 40 ? `${fields.prompt.slice(0, 40)}…` : fields.prompt;
        setFailed({ fields, message: `“${question}” wasn't saved. ${error}` });
        show(true); // reopen with the card, if the popup was already closed
      } else {
        saved.current++;
        refreshWhenIdle();
      }
    });
  };

  return (
    <>
      {variant === "icon" ? (
        <button className="btn-icon" aria-label="Add card" title="Add card" onClick={() => show(true)}>
          <PlusIcon />
        </button>
      ) : (
        <button className="btn btn-primary min-h-11 rounded-full px-5" onClick={() => show(true)}>
          <PlusIcon /> Add card
        </button>
      )}
      {open && (
        <CardDialog
          heading={`Add to ${deckTitle}`}
          isNew
          initial={failed?.fields}
          failed={failed}
          onSubmit={submit}
          onClose={() => show(false)}
        />
      )}
    </>
  );
}
