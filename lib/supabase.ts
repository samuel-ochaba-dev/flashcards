import { createClient } from "@supabase/supabase-js";

// Server-only. The service role key never reaches the browser
// (env vars without NEXT_PUBLIC_ are not sent to the client).
export function db() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see .env.example).");
  return createClient(url, key, { auth: { persistSession: false } });
}
