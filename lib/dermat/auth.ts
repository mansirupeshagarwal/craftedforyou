import { createHmac, timingSafeEqual } from "node:crypto";

export const DERMAT_COOKIE = "cfy-dermat";
export const SESSION_SECONDS = 60 * 60 * 12;

export function dermatPassword() {
  return process.env.DERMAT_PANEL_PASSWORD?.trim() ?? "";
}

/** Signed session with its own expiry, so a copied cookie stops working too. */
export function dermatToken(expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS) {
  const password = dermatPassword();
  if (!password) return "";
  return `${expires}.${createHmac("sha256", password).update(`crafted-for-you-dermat-panel:${expires}`).digest("hex")}`;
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
  const expires = Number(value?.split(".")[0]);
  if (!value || !(expires > Date.now() / 1000)) return false;
  const expected = dermatToken(expires);
  return expected !== "" && safeEqual(value, expected);
}

export function dermatApiToken() {
  return process.env.DERMAT_API_TOKEN?.trim() ?? "";
}

export function dermatBearerMatches(authHeader: string | null) {
  const expected = dermatApiToken();
  if (!expected || !authHeader) return false;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  if (!match) return false;
  return safeEqual(match[1].trim(), expected);
}
