import { connection } from "next/server";
import { NextResponse } from "next/server";
import { readIntakeChat, type IntakeKnown } from "@/lib/dermat/intake-helper";
import { patientById } from "@/lib/dermat/patients";
import { denyDermatRequest } from "@/lib/dermat/session";

function readKnown(value: unknown): IntakeKnown {
  if (!value || typeof value !== "object") return {};
  const input = value as Record<string, unknown>;
  const uses =
    input.uses && typeof input.uses === "object"
      ? Object.fromEntries(
          Object.entries(input.uses as Record<string, unknown>)
            .filter((entry): entry is [string, string] => typeof entry[1] === "string")
            .map(([id, text]) => [id, text.slice(0, 500)]),
        )
      : undefined;
  return {
    age: typeof input.age === "string" && input.age.trim() ? input.age.slice(0, 3) : undefined,
    pregnant: typeof input.pregnant === "boolean" ? input.pregnant : undefined,
    allergies: typeof input.allergies === "string" && input.allergies.trim() ? input.allergies.slice(0, 2000) : undefined,
    currentMeds: typeof input.currentMeds === "string" && input.currentMeds.trim() ? input.currentMeds.slice(0, 2000) : undefined,
    uses,
  };
}

export async function POST(request: Request) {
  await connection();
  const denied = await denyDermatRequest(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as {
    id?: string;
    chat?: string;
    known?: unknown;
  } | null;
  const chat = typeof body?.chat === "string" ? body.chat.trim().slice(0, 8000) : "";
  if (!body?.id) return NextResponse.json({ error: "Missing patient" }, { status: 400 });
  if (!chat) return NextResponse.json({ error: "Paste the WhatsApp chat first." }, { status: 400 });
  const patient = await patientById(body.id);
  if (!patient) return NextResponse.json({ error: "Unknown patient" }, { status: 404 });
  const result = await readIntakeChat(patient, chat, readKnown(body.known));
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
