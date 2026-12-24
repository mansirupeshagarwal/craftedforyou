import { connection } from "next/server";
import { NextResponse } from "next/server";
import { askIntake, readIntake } from "@/lib/dermat/intake";
import { patientById } from "@/lib/dermat/patients";
import { whatsappConfigured } from "@/lib/dermat/whatsapp";
import { denyDermatRequest } from "@/lib/dermat/session";

export async function GET(request: Request) {
  await connection();
  const denied = await denyDermatRequest(request);
  if (denied) return denied;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const intake = await readIntake(id);
  return NextResponse.json(
    {
      configured: whatsappConfigured(),
      intake,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  await connection();
  const denied = await denyDermatRequest(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as { id?: string } | null;
  if (!body?.id) return NextResponse.json({ error: "Missing patient" }, { status: 400 });
  const patient = await patientById(body.id);
  if (!patient) return NextResponse.json({ error: "Unknown patient" }, { status: 404 });
  const result = await askIntake(patient);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 503 });
  return NextResponse.json({ ok: true, intake: result.intake, windowOpen: result.windowOpen });
}
