import { createHmac, timingSafeEqual } from "node:crypto";

const GRAPH_VERSION = "v27.0";

export function whatsappConfigured() {
  return Boolean(process.env.WHATSAPP_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim());
}

export function whatsappVerifyToken() {
  return process.env.WHATSAPP_VERIFY_TOKEN?.trim() ?? "";
}

export function whatsappAppSecret() {
  return process.env.WHATSAPP_APP_SECRET?.trim() ?? "";
}

export function intakeTemplateName() {
  return process.env.WHATSAPP_INTAKE_TEMPLATE?.trim() || "dermat_intake";
}

export function intakeTemplateLang() {
  return process.env.WHATSAPP_INTAKE_TEMPLATE_LANG?.trim() || "en";
}

function phoneNumberId() {
  return process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() ?? "";
}

function token() {
  return process.env.WHATSAPP_TOKEN?.trim() ?? "";
}

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export function samePhone(left: string, right: string) {
  const a = digitsOnly(left);
  const b = digitsOnly(right);
  if (!a || !b) return false;
  return a === b || a.endsWith(b) || b.endsWith(a);
}

export function verifyWhatsAppSignature(rawBody: string, header: string | null) {
  const secret = whatsappAppSecret();
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const got = header.slice("sha256=".length);
  const a = Buffer.from(expected);
  const b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function graphPost(body: unknown) {
  if (!whatsappConfigured()) {
    return { ok: false as const, error: "WhatsApp Cloud API is not connected yet." };
  }
  const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId()}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
  if (!res.ok) {
    return { ok: false as const, error: json?.error?.message || "WhatsApp could not send the message." };
  }
  return { ok: true as const };
}

export async function sendWhatsAppText(to: string, text: string) {
  return graphPost({
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: digitsOnly(to),
    type: "text",
    text: { body: text, preview_url: false },
  });
}

export async function sendIntakeTemplate(to: string, firstName: string) {
  return graphPost({
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: digitsOnly(to),
    type: "template",
    template: {
      name: intakeTemplateName(),
      language: { code: intakeTemplateLang() },
      components: [
        {
          type: "body",
          parameters: [{ type: "text", text: firstName }],
        },
      ],
    },
  });
}
