import { z } from "zod";
import { patchConsult, readConsult } from "./consults";
import type { Patient } from "./data";
import { DermatError } from "./errors";
import { patientById } from "./patients";

const NOT_CONFIRMED = "not confirmed";
const notConfirmed = z.literal(NOT_CONFIRMED);
const answer = (max: number) => z.string().trim().min(1).max(max);

export const updateIntakeSchema = z.object({
  age: z.union([z.number().int().min(1).max(119), notConfirmed]).optional(),
  pregnantOrBreastfeeding: z.union([z.boolean(), notConfirmed]).optional().describe("Female patients only."),
  allergies: answer(2000).optional().describe('What the patient said, "None" if they said none, or "not confirmed".'),
  currentMedicines: answer(2000).optional().describe('What the patient said, "None" if they said none, or "not confirmed".'),
  routine: z
    .union([notConfirmed, z.array(z.object({ productId: z.string(), usage: answer(500) })).min(1).max(30)])
    .optional()
    .describe('"not confirmed" for the whole routine, or what they use for each product ID. A usage can also be "not confirmed".'),
});

function isNotConfirmed(value: unknown) {
  return typeof value === "string" && value.toLowerCase() === NOT_CONFIRMED;
}

function record(value: unknown) {
  return (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
}

export async function readIntakeFields(patient: Patient) {
  const consult = (await readConsult(patient.id))?.consult ?? {};
  const flags = record(consult.notConfirmed);
  const uses = record(consult.uses);
  const field = (key: string, value: unknown) => ({
    value: value === "" || value === undefined ? null : value,
    status: flags[key] === true ? NOT_CONFIRMED : value === "" || value === undefined ? "not recorded" : "recorded",
  });
  return {
    age: field("age", consult.age),
    // An unticked box is only a "no" when someone actually confirmed it.
    pregnantOrBreastfeeding:
      patient.sex === "Male"
        ? { value: null, status: "not applicable" }
        : field("pregnant", consult.pregnant === true || flags.pregnant === false ? consult.pregnant : undefined),
    allergies: field("allergies", consult.allergies),
    currentMedicines: field("currentMeds", consult.currentMeds),
    routine: {
      status: flags.routine === true ? NOT_CONFIRMED : "see products",
      products: patient.usesNow.map((item) => ({
        productId: item.id,
        label: item.label,
        ...field(`use:${item.id}`, uses[item.id] ?? item.name),
      })),
    },
  };
}

/** "Not confirmed" flags a field but keeps any earlier value, so a recorded allergy is never lost. */
export async function updateIntake(patientId: string, input: unknown) {
  const data = updateIntakeSchema.parse(input);
  const patient = await patientById(patientId);
  if (!patient) throw new DermatError("Unknown patient.", 404);
  if (Object.values(data).every((value) => value === undefined)) throw new DermatError("Send at least one intake field.");
  if (patient.sex === "Male" && data.pregnantOrBreastfeeding !== undefined) {
    throw new DermatError("Pregnancy is not recorded for a male patient.");
  }
  if (Array.isArray(data.routine)) {
    const known = new Set(patient.usesNow.map((item) => item.id));
    const unknown = data.routine.find((item) => !known.has(item.productId));
    if (unknown) throw new DermatError(`Unknown product ${unknown.productId}. Add it with add_product first.`, 404);
  }

  await patchConsult(patientId, (current) => {
    const consult: Record<string, unknown> = { ...current };
    const flags: Record<string, unknown> = { ...record(current.notConfirmed) };
    const set = (key: string, value: unknown, stored = value) => {
      if (value === undefined) return;
      flags[key] = isNotConfirmed(value);
      if (!flags[key]) consult[key] = stored;
    };
    set("age", data.age, String(data.age));
    if (typeof data.age === "number") consult.under18 = data.age < 18;
    set("pregnant", data.pregnantOrBreastfeeding);
    set("allergies", data.allergies);
    set("currentMeds", data.currentMedicines);
    if (isNotConfirmed(data.routine)) flags.routine = true;
    if (Array.isArray(data.routine)) {
      flags.routine = false;
      const uses = { ...record(current.uses) };
      for (const item of data.routine) {
        flags[`use:${item.productId}`] = isNotConfirmed(item.usage);
        if (!isNotConfirmed(item.usage)) uses[item.productId] = item.usage;
      }
      consult.uses = uses;
    }
    consult.notConfirmed = flags;
    return consult;
  });
  return readIntakeFields(patient);
}
