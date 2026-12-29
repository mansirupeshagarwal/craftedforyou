import { rateLimited } from "@/lib/rate-limit";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const limited = rateLimited(request, "newsletter", 10, 10);
  if (limited) return limited;

  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 120) {
    return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const record = { email, source: "newsletter", createdAt: new Date().toISOString() };
  const hook = process.env.LEAD_WEBHOOK_URL;
  if (!hook) {
    console.warn("[newsletter] LEAD_WEBHOOK_URL is not set. Subscriber only logged:", JSON.stringify(record));
    return Response.json({ ok: true });
  }

  try {
    const res = await fetch(hook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Webhook ${res.status}`);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("[newsletter] save failed", e);
    return Response.json({ error: "Could not subscribe right now. Please try again." }, { status: 502 });
  }
}
