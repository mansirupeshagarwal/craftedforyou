import { connection, NextResponse } from "next/server";
import { describeError, DermatError } from "./errors";
import { denyDermatRequest } from "./session";

/** Runs a dermat API handler behind the login, with uncached JSON and safe errors. */
export async function dermatJson(request: Request, run: () => Promise<unknown>, status = 200) {
  await connection();
  const denied = await denyDermatRequest(request);
  if (denied) return denied;
  try {
    return NextResponse.json(await run(), { status, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const { message, status: failed } = describeError(error);
    return NextResponse.json({ error: message }, { status: failed });
  }
}

export async function readBody(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new DermatError("Invalid JSON body.");
  return body as Record<string, unknown>;
}
