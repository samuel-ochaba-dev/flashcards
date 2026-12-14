"use client";

import { useActionState } from "react";
import { login } from "../actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);

  return (
    <div className="flex flex-1 items-center justify-center">
      <form action={action} className="card w-full max-w-sm space-y-5 p-7">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Flashcards</h1>
          <p className="mt-1 text-sm text-neutral-500">Enter your password to continue.</p>
        </div>
        <input
          type="password"
          name="password"
          placeholder="Password"
          autoComplete="current-password"
          autoFocus
          required
          className="input"
        />
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <button className="btn btn-primary w-full" disabled={pending}>
          {pending ? "Checking…" : "Enter"}
        </button>
      </form>
    </div>
  );
}
