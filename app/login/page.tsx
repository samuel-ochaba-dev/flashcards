"use client";

import { useActionState, useState } from "react";
import { authenticate } from "../actions";
import Logo, { LogoMark } from "@/components/Logo";
import Segmented from "@/components/Segmented";

type Mode = "login" | "signup";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");

  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="card grid w-full max-w-sm overflow-hidden lg:max-w-4xl lg:grid-cols-[1.05fr_1fr]">
        <BrandPanel />

        <div className="flex flex-col justify-center p-7 sm:p-9">
          <div className="lg:hidden">
            <Logo />
          </div>
          <h1 className="mt-6 text-2xl font-bold lg:mt-0">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
          <p className="mt-1 text-sm text-muted">
            {mode === "login" ? "Log in to pick up where you left off." : "Just a nickname and a password. No email needed."}
          </p>
          <div className="mt-6">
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
    </div>
  );
}

// Desktop-only marketing panel: what the app does, at a glance.
function BrandPanel() {
  const features = [
    ["Spaced repetition", "Cards come back right before you'd forget them."],
    ["Reminders that reach you", "A chime in the app, a notification on your phone."],
    ["Bring your own decks", "Write cards, or paste a whole deck as JSON."],
  ];
  return (
    <div className="relative hidden overflow-hidden bg-linear-to-br from-brand-600 via-brand-700 to-fuchsia-700 p-10 text-white lg:flex lg:flex-col [@media(max-height:760px)]:py-8">
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 h-72 w-72 rounded-full bg-white/15 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-28 -left-10 h-72 w-72 rounded-full bg-fuchsia-400/30 blur-3xl" />

      <div className="relative flex items-center gap-2.5">
        <LogoMark className="h-10 w-10 ring-1 ring-white/25" />
        <span className="text-xl font-bold">Flashcards</span>
      </div>

      <div className="relative mt-10 [@media(max-height:760px)]:mt-7">
        <h2 className="text-3xl leading-tight font-bold">Remember everything you learn.</h2>
        <ul className="mt-7 space-y-4">
          {features.map(([title, text]) => (
            <li key={title} className="flex gap-3">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/25">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              </span>
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="block text-sm text-white/70">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* A sample card, for flavor */}
      <div aria-hidden className="relative mt-auto pt-10 [@media(max-height:760px)]:hidden">
        <div className="absolute right-8 bottom-3 left-14 h-24 rotate-3 rounded-2xl bg-white/15 ring-1 ring-white/20" />
        <div className="relative rounded-2xl bg-white p-5 text-neutral-900 shadow-[0_20px_40px_-12px_rgb(0_0_0/0.45)]">
          <div className="flex items-center justify-between">
            <span className="chip bg-neutral-100 tracking-wide text-neutral-500 uppercase ring-1 ring-neutral-200">Question</span>
            <span className="chip bg-amber-100 text-amber-800">Due now</span>
          </div>
          <p className="mt-3 text-lg font-semibold">What is the powerhouse of the cell?</p>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs font-bold">
            <span className="rounded-lg bg-rose-50 py-2 text-rose-700">Again</span>
            <span className="rounded-lg bg-brand-50 py-2 text-brand-700">Good</span>
            <span className="rounded-lg bg-emerald-50 py-2 text-emerald-700">Easy</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function AuthForm({ mode }: { mode: Mode }) {
  const [error, action, pending] = useActionState(authenticate, null);
  const signup = mode === "signup";

  return (
    <form action={action} className="mt-5 space-y-3">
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
      {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">{error}</p>}
      <button className="btn btn-primary mt-2 w-full" disabled={pending}>
        {pending ? (signup ? "Creating…" : "Logging in…") : signup ? "Create account" : "Log in"}
      </button>
    </form>
  );
}
