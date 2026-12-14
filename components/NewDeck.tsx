"use client";

import { useState, useTransition } from "react";
import { EXAMPLE_JSON, parseDeckJson } from "@/lib/format";
import { saveDeck } from "@/app/actions";
import DeckEditor from "./DeckEditor";
import BackLink from "./BackLink";
import Errors from "./Errors";
import Segmented from "./Segmented";

export default function NewDeck() {
  const [tab, setTab] = useState<"manual" | "json">("manual");

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-1">
        <BackLink />
        <h1 className="text-2xl font-bold tracking-tight">New deck</h1>
      </div>
      <div className="mt-3 mb-4 shrink-0">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "manual", label: "Write cards" },
            { value: "json", label: "Paste JSON" },
          ]}
        />
      </div>
      {tab === "manual" ? (
        <DeckEditor deckId={null} initial={{ title: "", description: null, questions: [] }} />
      ) : (
        <ImportJson />
      )}
    </div>
  );
}

function ImportJson() {
  const [text, setText] = useState(EXAMPLE_JSON);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, start] = useTransition();

  const submit = () => {
    const { deck, errors } = parseDeckJson(text);
    setErrors(errors);
    if (!deck) return;
    start(async () => {
      const result = await saveDeck(null, deck);
      if (result?.errors.length) setErrors(result.errors);
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <p className="shrink-0 text-sm text-neutral-600 dark:text-neutral-400">
        A <code className="font-mono text-[13px]">title</code>, optional{" "}
        <code className="font-mono text-[13px]">description</code>, and{" "}
        <code className="font-mono text-[13px]">questions</code> with a{" "}
        <code className="font-mono text-[13px]">prompt</code> +{" "}
        <code className="font-mono text-[13px]">answer</code>. A bare array of questions works too.
      </p>
      <textarea
        className="input min-h-0 flex-1 resize-none font-mono sm:text-sm"
        value={text}
        onChange={(e) => setText(e.target.value)}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
      />
      <Errors errors={errors} />
      <div className="flex shrink-0 gap-3">
        <button className="btn btn-primary flex-1 sm:flex-none" onClick={submit} disabled={pending}>
          {pending ? "Importing…" : "Import deck"}
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => {
            setText("");
            setErrors([]);
          }}
        >
          Clear
        </button>
      </div>
    </div>
  );
}
