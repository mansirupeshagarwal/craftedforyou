import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { DERMAT_COOKIE, dermatBearerMatches, dermatCookieMatches } from "@/lib/dermat/auth";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const open = pathname === "/dermat/login" || pathname === "/api/dermat/login";
  if (open) return NextResponse.next();

  const ok =
    dermatCookieMatches(request.cookies.get(DERMAT_COOKIE)?.value) ||
    (pathname.startsWith("/api/dermat") && dermatBearerMatches(request.headers.get("authorization")));
  if (ok) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }

  if (pathname.startsWith("/api/dermat")) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const login = new URL("/dermat/login", request.url);
  login.searchParams.set("next", pathname);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/dermat", "/dermat/:path*", "/api/dermat/:path*"],
};
