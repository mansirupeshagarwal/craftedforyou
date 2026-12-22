import { createHmac, timingSafeEqual } from "node:crypto";

export const DERMAT_COOKIE = "cfy-dermat";

export function dermatPassword() {
  return process.env.DERMAT_PANEL_PASSWORD?.trim() ?? "";
}

export function dermatToken() {
  const password = dermatPassword();
  if (!password) return "";
  return createHmac("sha256", password).update("crafted-for-you-dermat-panel").digest("hex");
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function dermatPasswordMatches(value: string | undefined) {
  const expected = dermatPassword();
  if (!expected || !value) return false;
  return safeEqual(value, expected);
}

export function dermatCookieMatches(value: string | undefined) {
  const expected = dermatToken();
  if (!expected || !value) return false;
  return safeEqual(value, expected);
}
