export const AUTH_COOKIE = "fc_auth";

// The cookie holds a hash of APP_PASSWORD, so changing the password logs everyone out.
export async function authToken(): Promise<string> {
  const bytes = new TextEncoder().encode(`flashcards:${process.env.APP_PASSWORD ?? ""}`);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}
