import "server-only";
import type { ConcernId } from "./concerns";

/** Returns a normalised +91XXXXXXXXXX number, or null if it isn't a valid Indian mobile. */
export function normalisePhone(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "").replace(/^\+/, "");
  const national = digits.replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(national) ? `+91${national}` : null;
}

export async function saveLead(lead: {
  phone: string;
  name?: string;
  waConsent?: boolean;
  concern?: ConcernId | string;
  batchId?: string;
  skipped?: boolean;
}) {
  const record = {
    createdAt: new Date().toISOString(),
    name: lead.name ?? "",
    phone: lead.phone,
    waConsent: lead.waConsent ?? false,
    path: lead.skipped ? "skip" : "scan",
    concern: lead.concern ?? "",
    batchId: lead.batchId ?? "",
    source: "unfilter-you",
  };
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
    redirect: "follow",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Lead webhook responded ${res.status}`);
}
