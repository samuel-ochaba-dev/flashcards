// Signed session cookie: "<payload>.<signature>", where payload = base64url(JSON {id, name}).
// Signed with HMAC-SHA256 using a key derived from SUPABASE_SERVICE_ROLE_KEY (already secret,
// already set), so no extra env var is needed. Works in the proxy and on the server.

export const SESSION_COOKIE = "fc_session";
export type SessionUser = { id: string; name: string };

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): string {
  return atob(s.replace(/-/g, "+").replace(/_/g, "/"));
}

// The HMAC key is imported once per process (every request checks the cookie, often several times).
let keyPromise: Promise<CryptoKey> | undefined;
function signingKey(): Promise<CryptoKey> {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set.");
  keyPromise ??= crypto.subtle
    .importKey("raw", enc.encode(`flashcards-session:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
    .catch((e) => {
      keyPromise = undefined; // don't cache a failure
      throw e;
    });
  return keyPromise;
}

async function sign(data: string): Promise<string> {
  const key = await signingKey();
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data))));
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  const payload = b64url(enc.encode(JSON.stringify(user)));
  return `${payload}.${await sign(payload)}`;
}

export async function readSessionToken(token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = await sign(payload);
  // constant-time compare
  let diff = expected.length ^ sig.length;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ (sig.charCodeAt(i) || 0);
  if (diff !== 0) return null;
  try {
    const user = JSON.parse(fromB64url(payload));
    return typeof user?.id === "string" && typeof user?.name === "string" ? user : null;
  } catch {
    return null;
  }
}
