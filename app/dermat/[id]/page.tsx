import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { patientById } from "@/lib/dermat/patients";
import { requireDermatPage } from "@/lib/dermat/session";
import PatientPanel from "../PatientPanel";

async function PatientLoader({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireDermatPage();
  const { id } = await params;
  const patient = await patientById(id);
  if (!patient) notFound();
  return <PatientPanel patient={patient} />;
}

export default function DermatPatientPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="dp-patient">Loading patient…</main>}>
      <PatientLoader params={params} />
    </Suspense>
  );
}
