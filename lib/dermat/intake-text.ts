import type { Patient } from "./data";

export type IntakeAnswers = {
  age?: string;
  pregnant?: boolean;
  allergies?: string;
  currentMeds?: string;
  uses?: Record<string, string>;
};

export function intakeQuestions(patient: Patient) {
  const products = patient.usesNow.map((item) => item.label.toLowerCase()).join(", ");
  const lines = [
    `Hi ${patient.shortName}, before your skin consult I need a few details.`,
    "",
    patient.sex === "Female"
      ? "How old are you, and are you pregnant or breastfeeding?"
      : "How old are you?",
    "",
    "Any allergies, and any medicines you take?",
    "",
    `And what do you currently use for ${products}?`,
    "",
    "You can reply in your own words.",
  ];
  return lines.join("\n");
}

export function intakeWhatsAppUrl(patient: Patient, text = intakeQuestions(patient)) {
  return `https://wa.me/${patient.phoneDigits}?text=${encodeURIComponent(text)}`;
}

export function missingIntakeFields(
  answers: IntakeAnswers,
  patient: Patient,
  known?: {
    age?: string;
    pregnant?: boolean;
    allergies?: string;
    currentMeds?: string;
    uses?: Record<string, string>;
  },
) {
  const missing: string[] = [];
  if (!(answers.age || known?.age)) missing.push("age");
  if (patient.sex === "Female" && answers.pregnant === undefined && known?.pregnant === undefined) {
    missing.push("pregnant or breastfeeding");
  }
  if (!(answers.allergies || known?.allergies)) missing.push("allergies");
  if (!(answers.currentMeds || known?.currentMeds)) missing.push("current medicines");
  for (const item of patient.usesNow) {
    if (!(answers.uses?.[item.id] || known?.uses?.[item.id])) missing.push(item.label.toLowerCase());
  }
  return missing;
}

export function fallbackFollowUp(patient: Patient, missing: string[]) {
  if (!missing.length) return "";
  if (missing.length === 1) {
    return `Thanks ${patient.shortName}. Could you also tell me your ${missing[0]}?`;
  }
  const last = missing[missing.length - 1];
  const rest = missing.slice(0, -1).join(", ");
  return `Thanks ${patient.shortName}. Could you also tell me your ${rest}, and ${last}?`;
}

function freeAge(text: string) {
  const match =
    text.match(/\b(?:i(?:'|’)m|i am|age(?: is)?)\s+(\d{1,3})\b/i) ||
    text.match(/\b(\d{1,3})\s*(?:years|yrs|year old|saal)\b/i);
  return match?.[1] ?? "";
}

function freePregnant(text: string) {
  if (/\bnot\b.{0,40}\b(pregnant|breastfeeding)\b|\b(pregnant|breastfeeding)\b.{0,12}\bno\b/i.test(text)) return false;
  if (/\b(?:i am|i'm|yes[,.]?)\b.{0,24}\b(pregnant|breastfeeding)\b/i.test(text)) return true;
  return null;
}

function freeNone(text: string, stem: string) {
  const pattern = new RegExp(`\\b(?:no|none|nil|nahi|nahin)\\b.{0,24}\\b${stem}|\\b${stem}\\w*.{0,24}\\b(?:no|none|nil|nahi|nahin)\\b`, "i");
  return pattern.test(text) ? "None" : "";
}

function yesNo(value: string) {
  const text = value.trim().toLowerCase();
  if (/^(yes|y|haan|ha)\b/.test(text)) return true;
  if (/^(no|n|nahi|nahin)\b/.test(text)) return false;
  return null;
}

function clip(value: string, max: number) {
  return value.trim().slice(0, max);
}

export function parseIntake(text: string, patient: Patient): IntakeAnswers {
  const answers: IntakeAnswers = { uses: {} };
  const lines = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const numbered = new Map<number, string>();
  for (const line of lines) {
    const match = line.match(/^(\d+)[\).\:\-]\s*(.+)$/);
    if (match) numbered.set(Number(match[1]), match[2].trim());
  }

  const labeled = (pattern: RegExp) => {
    const line = lines.find((item) => pattern.test(item));
    if (!line) return "";
    return line.replace(pattern, "").replace(/^[\s:\-]+/, "").trim();
  };

  let n = 1;
  const ageRaw = numbered.get(n) || labeled(/^(age)\b/i) || freeAge(text);
  n += 1;
  const ageDigits = ageRaw.replace(/\D/g, "").slice(0, 3);
  const years = Number(ageDigits);
  if (ageDigits && years > 0 && years < 120) answers.age = ageDigits;

  if (patient.sex === "Female") {
    const pregRaw = numbered.get(n) || labeled(/^(pregnant|breastfeeding|pregnant or breastfeeding)\b/i);
    n += 1;
    const preg = yesNo(pregRaw) ?? freePregnant(text);
    if (preg !== null) answers.pregnant = preg;
  }

  const allergies = numbered.get(n) || labeled(/^(allerg(?:y|ies))\b/i) || freeNone(text, "allerg");
  n += 1;
  if (allergies) answers.allergies = clip(allergies, 2000);

  const meds = numbered.get(n) || labeled(/^(current medicines?(?: taken)?|medicines?|medication)\b/i) || freeNone(text, "medic");
  n += 1;
  if (meds) answers.currentMeds = clip(meds, 2000);

  for (const item of patient.usesNow) {
    const value = numbered.get(n) || labeled(new RegExp(`^(${item.label}|${item.id})\\b`, "i"));
    n += 1;
    if (value) answers.uses![item.id] = clip(value, 500);
  }

  if (answers.uses && Object.keys(answers.uses).length === 0) delete answers.uses;
  return answers;
}

export function intakeLooksFilled(answers: IntakeAnswers) {
  return Boolean(answers.age || answers.allergies || answers.currentMeds || answers.pregnant !== undefined || (answers.uses && Object.keys(answers.uses).length));
}
