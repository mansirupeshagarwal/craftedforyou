import { NextResponse } from "next/server";
import { DERMAT_COOKIE, dermatPassword, dermatPasswordMatches, dermatToken } from "@/lib/dermat/auth";

export async function POST(request: Request) {
  const password = dermatPassword();
  if (!password) {
    return NextResponse.json({ error: "Panel password is not set." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as { password?: string } | null;
  if (!dermatPasswordMatches(body?.password)) {
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(DERMAT_COOKIE, dermatToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}
