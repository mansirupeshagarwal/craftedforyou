import { connection } from "next/server";
import { NextResponse } from "next/server";
import { readConsult, readDoctorSave, writeConsult } from "@/lib/dermat/consults";
import { patientById } from "@/lib/dermat/patients";
import { denyDermatRequest } from "@/lib/dermat/session";

export async function GET(request: Request) {
  await connection();
  const denied = await denyDermatRequest(request);
  if (denied) return denied;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const record = await readConsult(id);
  const doctor = await readDoctorSave();
  return NextResponse.json(
    {
      savedAt: record?.savedAt ?? 0,
      consult: record?.consult ?? null,
      doctor: record?.doctor?.doctorName || record?.doctor?.regNo || record?.doctor?.signature ? record.doctor : doctor,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function PUT(request: Request) {
  await connection();
  const denied = await denyDermatRequest(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as {
    id?: string;
    consult?: unknown;
    doctor?: unknown;
    baseSavedAt?: unknown;
  } | null;
  if (!body?.id) return NextResponse.json({ error: "Missing patient" }, { status: 400 });
  if (!(await patientById(body.id))) return NextResponse.json({ error: "Unknown patient" }, { status: 404 });
  const baseSavedAt = typeof body.baseSavedAt === "number" ? body.baseSavedAt : 0;
  const result = await writeConsult(body.id, body.consult, body.doctor, baseSavedAt);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, savedAt: result.record?.savedAt ?? 0, consult: result.record?.consult ?? null, doctor: result.doctor ?? null },
      { status: result.status },
    );
  }
  return NextResponse.json({ savedAt: result.record.savedAt, consult: result.record.consult, doctor: result.record.doctor });
}
