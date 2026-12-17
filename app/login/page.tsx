"use client";

import { useActionState, useState } from "react";
import { authenticate } from "../actions";
import Logo from "@/components/Logo";
import Segmented from "@/components/Segmented";

type Mode = "login" | "signup";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");

  return (
    <div className="page-in grid min-h-0 flex-1 items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:px-4">
      <BrandPanel />

      <div className="mx-auto flex w-full max-w-sm flex-col justify-center">
        <div className="lg:hidden">
          <Logo />
        </div>
        <h1 className="mt-8 font-display text-[34px] leading-[1.08] font-normal tracking-[-0.025em] lg:mt-0">
          {mode === "login" ? (
            <>
              Welcome <span className="italic">back</span>.
            </>
          ) : (
            <>
              Make an <span className="italic">account</span>.
            </>
          )}
        </h1>
        <p className="mt-2 text-[14px] text-muted">
          {mode === "login" ? "Log in to pick up where you left off." : "Just a nickname and a password. No email needed."}
        </p>
        <div className="mt-7">
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: "login", label: "Log in" },
              { value: "signup", label: "Create account" },
            ]}
          />
        </div>
        {/* key: switching tabs starts a fresh form (clears errors) */}
        <AuthForm key={mode} mode={mode} />
      </div>
    </div>
  );
}

// Desktop-only: what the app is, at a glance, with a paper specimen of a card.
function BrandPanel() {
  const points = [
    ["Spaced repetition", "Each card returns right before you'd forget it."],
    ["Reminders that reach you", "A soft chime in the app, a notification on your phone."],
    ["Your own decks", "Write cards by hand, or paste a whole deck as JSON."],
  ];
  return (
    <div className="relative hidden h-full max-h-[720px] flex-col justify-between gap-6 rounded-[28px] bg-surface-2/70 p-10 shadow-[0_0_0_1px_var(--line)] lg:flex [@media(max-height:820px)]:p-8">
      <Logo />

      <div>
        <h2 className="font-display text-[50px] leading-[1.02] font-normal tracking-[-0.03em] [@media(max-height:820px)]:text-[42px]">
          Remember
          <br />
          <span className="italic">everything</span> you learn.
        </h2>

        {/* Specimen card: the back one peeks out, the front one shows a question */}
        <div aria-hidden className="relative mt-9 mr-10 [@media(max-height:700px)]:hidden">
          <div className="absolute inset-x-6 -top-3 h-full rotate-[2.5deg] rounded-[18px] bg-surface opacity-70 shadow-[0_0_0_1px_var(--line)]" />
          <div className="card-raised relative rounded-[18px] p-5">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <span className="eyebrow flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#4f7a5f]" /> Question
              </span>
              <span className="flex items-center gap-1.5 text-[12px] font-medium text-ember">
                <span className="h-1.5 w-1.5 rounded-full bg-ember" /> Due now
              </span>
            </div>
            <p className="mt-4 font-display text-[22px] leading-snug tracking-[-0.015em]">What is the powerhouse of the cell?</p>
            <div className="mt-5 grid grid-cols-3 gap-2 text-[12.5px] font-medium">
              <span className="flex items-center gap-1.5 rounded-xl px-3 py-2 shadow-[0_0_0_1px_var(--line-strong)]">
                <span className="h-1.5 w-1.5 rounded-full bg-again" /> Again
              </span>
              <span className="rounded-xl bg-ink px-3 py-2 text-on-ink">Good</span>
              <span className="flex items-center gap-1.5 rounded-xl px-3 py-2 shadow-[0_0_0_1px_var(--line-strong)]">
                <span className="h-1.5 w-1.5 rounded-full bg-easy" /> Easy
              </span>
            </div>
          </div>
        </div>
      </div>

      <ol className="divide-y divide-line border-t border-line">
        {points.map(([title, text], n) => (
          <li key={title} className="flex gap-4 py-3 [@media(max-height:820px)]:py-2.5">
            <span className="w-5 shrink-0 pt-px font-display text-[14px] text-faint italic tabular-nums">0{n + 1}</span>
            <span className="min-w-0">
              <span className="block text-[14px] font-medium">{title}</span>
              <span className="block text-[13px] text-muted">{text}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function AuthForm({ mode }: { mode: Mode }) {
  const [error, action, pending] = useActionState(authenticate, null);
  const signup = mode === "signup";

  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="mode" value={mode} />
      <label className="block">
        <span className="label">Nickname</span>
        <input
          name="nickname"
          placeholder="e.g. alex_k"
          aria-label="Nickname"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          minLength={3}
          maxLength={30}
          pattern="[A-Za-z0-9_.\-]+"
          title="Letters, numbers, dots, dashes or underscores"
          required
          autoFocus
          className="input"
        />
      </label>
      <label className="block">
        <span className="label">Password</span>
        <input
          type="password"
          name="password"
          placeholder={signup ? "6+ characters" : "Your password"}
          aria-label="Password"
          autoComplete={signup ? "new-password" : "current-password"}
          minLength={signup ? 6 : undefined}
          required
          className="input"
        />
      </label>
      {error && (
        <p role="alert" className="page-in rounded-xl bg-again-soft px-3.5 py-2.5 text-[13px] text-ink-soft ring-1 ring-again/20">
          {error}
        </p>
      )}
      <button className="btn btn-primary mt-2 w-full rounded-full" disabled={pending}>
        {pending ? (signup ? "Creating…" : "Logging in…") : signup ? "Create account" : "Log in"}
      </button>
    </form>
  );
}
