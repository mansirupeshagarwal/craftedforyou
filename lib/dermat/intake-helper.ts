import { generateText, Output } from "ai";
import { z } from "zod";
import type { Patient } from "./data";
import {
  fallbackFollowUp,
  missingIntakeFields,
  parseIntake,
  type IntakeAnswers,
} from "./intake-text";

const MODEL = process.env.AI_GATEWAY_MODEL?.trim() || "anthropic/claude-sonnet-5.6";

const helperSchema = z.object({
  age: z.string().nullable(),
  pregnant: z.boolean().nullable(),
  allergies: z.string().nullable(),
  currentMeds: z.string().nullable(),
  uses: z.array(
    z.object({
      id: z.string(),
      value: z.string().nullable(),
    }),
  ),
  followUp: z.string().nullable(),
});

export type IntakeKnown = {
  age?: string;
  pregnant?: boolean;
  allergies?: string;
  currentMeds?: string;
  uses?: Record<string, string>;
};

export type IntakeHelperResult = {
  answers: IntakeAnswers;
  missing: string[];
  followUp: string;
  notice: string;
};

function clip(value: string | null | undefined, max: number) {
  const text = value?.trim() ?? "";
  return text ? text.slice(0, max) : "";
}

function ageFrom(value: string | null | undefined) {
  const digits = (value ?? "").replace(/\D/g, "").slice(0, 3);
  const years = Number(digits);
  return digits && years > 0 && years < 120 ? digits : "";
}

function answersFromModel(output: z.infer<typeof helperSchema>, patient: Patient): IntakeAnswers {
  const answers: IntakeAnswers = { uses: {} };
  const age = ageFrom(output.age);
  if (age) answers.age = age;
  if (patient.sex === "Female" && output.pregnant !== null) answers.pregnant = output.pregnant;
  const allergies = clip(output.allergies, 2000);
  if (allergies) answers.allergies = allergies;
  const meds = clip(output.currentMeds, 2000);
  if (meds) answers.currentMeds = meds;
  const allowed = new Set(patient.usesNow.map((item) => item.id));
  for (const item of output.uses) {
    if (!allowed.has(item.id)) continue;
    const value = clip(item.value, 500);
    if (value) answers.uses![item.id] = value;
  }
  if (answers.uses && Object.keys(answers.uses).length === 0) delete answers.uses;
  return answers;
}

function mergeKnown(answers: IntakeAnswers, known: IntakeKnown | undefined, patient: Patient): IntakeAnswers {
  const knownUses = Object.fromEntries(
    Object.entries(known?.uses ?? {}).filter(([, value]) => value.trim()),
  );
  const next: IntakeAnswers = { uses: { ...knownUses, ...(answers.uses ?? {}) } };
  next.age = answers.age || known?.age?.trim();
  if (patient.sex === "Female") {
    if (answers.pregnant !== undefined) next.pregnant = answers.pregnant;
    else if (known?.pregnant !== undefined) next.pregnant = known.pregnant;
  }
  next.allergies = answers.allergies || known?.allergies?.trim();
  next.currentMeds = answers.currentMeds || known?.currentMeds?.trim();
  if (!next.age) delete next.age;
  if (!next.allergies) delete next.allergies;
  if (!next.currentMeds) delete next.currentMeds;
  if (next.uses && Object.keys(next.uses).length === 0) delete next.uses;
  return next;
}

export async function readIntakeChat(patient: Patient, chat: string, known?: IntakeKnown): Promise<IntakeHelperResult> {
  const fallback = mergeKnown(parseIntake(chat, patient), known, patient);
  const localResult = (notice = ""): IntakeHelperResult => {
    const missing = missingIntakeFields(fallback, patient);
    return { answers: fallback, missing, followUp: fallbackFollowUp(patient, missing), notice };
  };
  try {
    const { output } = await generateText({
      model: MODEL,
      output: Output.object({ schema: helperSchema }),
      instructions: [
        "You help a dermatology clinic read a WhatsApp chat with a patient.",
        "Extract only facts the patient actually stated. Do not invent products, ages, or medicines.",
        "The chat may be English, Hindi, or Hinglish, numbered or free-form, and may include the clinic's own questions.",
        "If the patient says none, nil, no, or nahi for allergies or medicines, store None.",
        "pregnant is true only if they say they are pregnant or breastfeeding. false if they say no. null if not mentioned.",
        "For male patients, always return pregnant as null.",
        "uses ids must match the provided product ids. value is the product or routine they named.",
        "followUp is a short WhatsApp message asking only for details that are still missing after this chat and the already known fields.",
        "Write followUp in simple English, warm and conversational, using the patient's first name. No numbered questionnaire.",
        "If nothing is missing, followUp must be null.",
      ].join(" "),
      prompt: JSON.stringify({
        patient: {
          shortName: patient.shortName,
          sex: patient.sex,
          usesNow: patient.usesNow.map((item) => ({ id: item.id, label: item.label })),
        },
        known: known ?? {},
        chat,
      }),
    });
    if (!output) return localResult();
    const answers = mergeKnown(answersFromModel(output, patient), known, patient);
    const missing = missingIntakeFields(answers, patient);
    const followUp = missing.length ? clip(output.followUp, 1000) || fallbackFollowUp(patient, missing) : "";
    return { answers, missing, followUp, notice: "" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const credits = /free tier|buy ai gateway credit|credits/i.test(message);
    return localResult(
      credits
        ? "Claude needs AI Gateway credits. I filled what the wording already made clear."
        : "",
    );
  }
}
