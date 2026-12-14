import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, authToken } from "@/lib/auth";

// Next 16 calls middleware "proxy". Anyone without the right cookie goes to /login.
export async function proxy(req: NextRequest) {
  if (req.nextUrl.pathname === "/login") return NextResponse.next();

  const cookie = req.cookies.get(AUTH_COOKIE)?.value;
  if (process.env.APP_PASSWORD && cookie === (await authToken())) return NextResponse.next();

  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
