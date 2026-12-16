import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-only. The service role key never reaches the browser
// (env vars without NEXT_PUBLIC_ are not sent to the client).
// One client per server process: it holds no per-user state (no auth session), so it's safe to reuse.
let client: SupabaseClient | undefined;

export function db() {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see .env.example).");
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}
