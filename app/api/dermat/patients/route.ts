import { dermatJson, readBody } from "@/lib/dermat/http";
import { createPatient, homePatients } from "@/lib/dermat/patients";

export async function GET(request: Request) {
  return dermatJson(request, async () => ({ patients: await homePatients() }));
}

export async function POST(request: Request) {
  return dermatJson(
    request,
    async () => {
      const patient = await createPatient(await readBody(request));
      return { patient, url: `/dermat/${patient.id}` };
    },
    201,
  );
}
