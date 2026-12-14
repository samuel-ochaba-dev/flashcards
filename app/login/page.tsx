"use client";

import { useActionState, useState } from "react";
import { authenticate } from "../actions";
import Segmented from "@/components/Segmented";

type Mode = "login" | "signup";

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>("login");

  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="card w-full max-w-sm space-y-5 p-7">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Flashcards</h1>
          <p className="mt-1 text-sm text-neutral-500">
            {mode === "login" ? "Welcome back." : "Pick a nickname and a password."}
          </p>
        </div>
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "login", label: "Log in" },
            { value: "signup", label: "Create account" },
          ]}
        />
        {/* key: switching tabs starts a fresh form (clears errors) */}
        <AuthForm key={mode} mode={mode} />
      </div>
    </div>
  );
}

function AuthForm({ mode }: { mode: Mode }) {
  const [error, action, pending] = useActionState(authenticate, null);
  const signup = mode === "signup";

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="mode" value={mode} />
      <input
        name="nickname"
        placeholder="Nickname"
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
      <input
        type="password"
        name="password"
        placeholder={signup ? "Password (6+ characters)" : "Password"}
        aria-label="Password"
        autoComplete={signup ? "new-password" : "current-password"}
        minLength={signup ? 6 : undefined}
        required
        className="input"
      />
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <button className="btn btn-primary w-full" disabled={pending}>
        {pending ? (signup ? "Creating…" : "Logging in…") : signup ? "Create account" : "Log in"}
      </button>
    </form>
  );
}
