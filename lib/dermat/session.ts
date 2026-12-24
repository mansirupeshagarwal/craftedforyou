import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { DERMAT_COOKIE, dermatBearerMatches, dermatCookieMatches } from "./auth";

/** Second check behind proxy.ts, right next to the patient data. */
export async function requireDermatPage() {
  if (!dermatCookieMatches((await cookies()).get(DERMAT_COOKIE)?.value)) redirect("/dermat/login");
}

/** Returns a 401 response when the request is not signed in, otherwise null. */
export async function denyDermatRequest(request: Request) {
  if (dermatBearerMatches(request.headers.get("authorization"))) return null;
  if (dermatCookieMatches((await cookies()).get(DERMAT_COOKIE)?.value)) return null;
  return NextResponse.json({ error: "Sign in required" }, { status: 401, headers: { "Cache-Control": "no-store" } });
}
