import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, readSessionToken } from "@/lib/auth";

// Next 16 calls middleware "proxy". Not logged in → /login. Logged in and on /login → home.
export async function proxy(req: NextRequest) {
  const user = await readSessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  const onLogin = req.nextUrl.pathname === "/login";

  if (onLogin) return user ? NextResponse.redirect(new URL("/", req.url)) : NextResponse.next();
  if (user) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = {
  // Public: static files, the app manifest/icons/service worker (needed before login),
  // and the cron endpoint (it checks its own secret).
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|icon-192.png|icon-512.png|apple-touch-icon.png|api/reminders).*)",
  ],
};
