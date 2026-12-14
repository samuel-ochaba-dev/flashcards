"use client";

import { useState, useTransition } from "react";
import { EXAMPLE_JSON, parseDeckJson } from "@/lib/format";
import { saveDeck } from "@/app/actions";
import DeckEditor from "./DeckEditor";
import Errors from "./Errors";
import { CodeBox } from "./ExportDialog";
import PageHeader from "./PageHeader";
import Segmented from "./Segmented";

export default function NewDeck() {
  const [tab, setTab] = useState<"manual" | "json">("manual");

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col gap-4">
      <PageHeader back="/cards" eyebrow="Create" title="New deck" />
      <div className="shrink-0">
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

  const barButton = "h-7 cursor-pointer rounded-md px-2 text-xs font-semibold text-white/60 transition hover:bg-white/10 hover:text-white";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <CodeBox
        label="deck.json"
        actions={
          <>
            <button className={barButton} onClick={() => (setText(EXAMPLE_JSON), setErrors([]))}>
              Example
            </button>
            <button className={barButton} onClick={() => (setText(""), setErrors([]))}>
              Clear
            </button>
          </>
        }
      >
        <textarea
          aria-label="Deck JSON"
          className="code-area"
          value={text}
          placeholder='{ "title": "…", "questions": [{ "prompt": "…", "answer": "…" }] }'
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
        />
      </CodeBox>
      <Errors errors={errors} />
      <div className="card flex shrink-0 items-center gap-2 p-2 pl-3.5">
        <p className="min-w-0 flex-1 text-xs text-muted">
          Needs a <code className="font-semibold text-ink">title</code> and <code className="font-semibold text-ink">questions</code>
          <span className="hidden sm:inline">, each with a prompt and an answer</span>.
        </p>
        <button className="btn btn-primary min-h-11 shrink-0 px-5" onClick={submit} disabled={pending}>
          {pending ? "Importing…" : "Import deck"}
        </button>
      </div>
    </div>
  );
}
