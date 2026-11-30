import "server-only";
import type { ConcernId } from "./concerns";

/** Returns a normalised +91XXXXXXXXXX number, or null if it isn't a valid Indian mobile. */
export function normalisePhone(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "").replace(/^\+/, "");
  const national = digits.replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(national) ? `+91${national}` : null;
}

export async function saveLead(lead: { phone: string; concern: ConcernId; batchId: string }) {
  const record = { ...lead, source: "analyze-my-skin", createdAt: new Date().toISOString() };
  const hook = process.env.LEAD_WEBHOOK_URL;

  if (!hook) {
    // No destination configured: keep the lead in the server log rather than dropping it silently.
    console.warn("[lead] LEAD_WEBHOOK_URL is not set. Lead only logged:", JSON.stringify(record));
    return;
  }

  const res = await fetch(hook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(record),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Lead webhook responded ${res.status}`);
}
