import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PATIENT_IDS, patientById } from "@/lib/dermat/patients";
import PatientPanel from "../PatientPanel";

export function generateStaticParams() {
  return PATIENT_IDS.map((id) => ({ id }));
}

async function PatientLoader({ params }: { params: Promise<{ id: string }> }) {
  await connection();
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
