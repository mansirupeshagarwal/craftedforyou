import { DermatError } from "@/lib/dermat/errors";
import { dermatJson, readBody } from "@/lib/dermat/http";
import { readIntakeFields } from "@/lib/dermat/intake-update";
import { deletePatient, editPatient, patientById } from "@/lib/dermat/patients";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  return dermatJson(request, async () => {
    const patient = await patientById((await params).id);
    if (!patient) throw new DermatError("Unknown patient.", 404);
    return { patient, intake: await readIntakeFields(patient) };
  });
}

export async function PATCH(request: Request, { params }: Context) {
  return dermatJson(request, async () => ({ patient: await editPatient((await params).id, await readBody(request)) }));
}

export async function DELETE(request: Request, { params }: Context) {
  return dermatJson(request, async () => ({ deleted: await deletePatient((await params).id, (await readBody(request)).confirmName) }));
}
