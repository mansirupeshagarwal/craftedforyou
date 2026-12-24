import { z } from "zod";
import { DermatError } from "@/lib/dermat/errors";
import { dermatJson, readBody } from "@/lib/dermat/http";
import { createPatient } from "@/lib/dermat/patients";
import { fetchHautSubjectProfile, hautConfigured, listHautSubjects } from "@/lib/haut";

const importSchema = z.object({
  subjectId: z.string().trim().min(1),
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(6).max(30),
  sex: z.enum(["Female", "Male"]),
  caseId: z.enum(["A1", "A2", "A3", "P1", "P2", "P3", "M1", "M2", "M3"]),
  callLabel: z.string().trim().max(120).optional(),
});

export async function GET(request: Request) {
  return dermatJson(request, async () => {
    if (!hautConfigured()) throw new DermatError("Haut.AI (skaiadmin) is not configured on this server.", 503);
    const params = new URL(request.url).searchParams;
    const subjectId = params.get("subjectId")?.trim();
    if (subjectId) {
      const profile = await fetchHautSubjectProfile(subjectId);
      return { scanDate: profile.scanDate, skinType: profile.skinType, scores: profile.scores };
    }
    const subjects = await listHautSubjects(params.get("q") ?? "");
    return { subjects };
  });
}

export async function POST(request: Request) {
  return dermatJson(
    request,
    async () => {
      if (!hautConfigured()) throw new DermatError("Haut.AI (skaiadmin) is not configured on this server.", 503);
      const data = importSchema.parse(await readBody(request));
      const profile = await fetchHautSubjectProfile(data.subjectId);
      const patient = await createPatient({
        name: data.name,
        phone: data.phone,
        sex: data.sex,
        caseId: data.caseId,
        callLabel: data.callLabel || undefined,
        scanDate: profile.scanDate,
        skinType: profile.skinType,
        scores: profile.scores,
        imageUrl: profile.photoUrl,
      });
      return { patient, url: `/dermat/${patient.id}` };
    },
    201,
  );
}
