import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, put } from "@vercel/blob";
import { readConsult, readDoctorSave, writeConsult } from "./consults";
import type { Patient } from "./data";
import { intakeLooksFilled, intakeQuestions, parseIntake, type IntakeAnswers } from "./intake-text";
import { loadPatients } from "./patients";
import { samePhone, sendIntakeTemplate, sendWhatsAppText, whatsappConfigured } from "./whatsapp";

export type { IntakeAnswers };

const LOCAL_DIR = path.join(process.cwd(), "private", "dermat", "intake");
const BLOB_DIR = "dermat/intake";
const WINDOW_MS = 24 * 60 * 60 * 1000;

export type IntakeRecord = {
  status: "asked" | "waiting" | "received" | "partial";
  askedAt: number;
  lastInboundAt: number;
  questionsSentAt: number;
  receivedAt: number;
  replies: string[];
  messageIds: string[];
  answers: IntakeAnswers;
};

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

async function localStoreReady() {
  try {
    await readFile(path.join(process.cwd(), "private", "dermat", "patients.json"), "utf8");
    return true;
  } catch {
    return false;
  }
}

async function readJson(name: string) {
  if (await localStoreReady()) {
    try {
      return JSON.parse(await readFile(path.join(LOCAL_DIR, name), "utf8")) as unknown;
    } catch {
      return null;
    }
  }
  try {
    const blob = await get(`${BLOB_DIR}/${name}`, { access: "private", useCache: false });
    if (!blob || blob.statusCode !== 200 || !blob.stream) return null;
    return JSON.parse(await new Response(blob.stream).text()) as unknown;
  } catch {
    return null;
  }
}

async function writeJson(name: string, value: unknown) {
  if (await localStoreReady()) {
    await mkdir(LOCAL_DIR, { recursive: true });
    await writeFile(path.join(LOCAL_DIR, name), JSON.stringify(value), "utf8");
    return;
  }
  await put(`${BLOB_DIR}/${name}`, JSON.stringify(value), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}

function emptyIntake(): IntakeRecord {
  return {
    status: "asked",
    askedAt: 0,
    lastInboundAt: 0,
    questionsSentAt: 0,
    receivedAt: 0,
    replies: [],
    messageIds: [],
    answers: {},
  };
}

function cleanIntake(value: unknown): IntakeRecord {
  const raw = asRecord(value);
  const answers = asRecord(raw.answers);
  const uses = asRecord(answers.uses);
  return {
    status: raw.status === "waiting" || raw.status === "received" || raw.status === "partial" ? raw.status : "asked",
    askedAt: typeof raw.askedAt === "number" ? raw.askedAt : 0,
    lastInboundAt: typeof raw.lastInboundAt === "number" ? raw.lastInboundAt : 0,
    questionsSentAt: typeof raw.questionsSentAt === "number" ? raw.questionsSentAt : 0,
    receivedAt: typeof raw.receivedAt === "number" ? raw.receivedAt : 0,
    replies: Array.isArray(raw.replies) ? raw.replies.filter((item): item is string => typeof item === "string").slice(-20) : [],
    messageIds: Array.isArray(raw.messageIds) ? raw.messageIds.filter((item): item is string => typeof item === "string").slice(-40) : [],
    answers: {
      age: typeof answers.age === "string" ? answers.age : undefined,
      pregnant: typeof answers.pregnant === "boolean" ? answers.pregnant : undefined,
      allergies: typeof answers.allergies === "string" ? answers.allergies : undefined,
      currentMeds: typeof answers.currentMeds === "string" ? answers.currentMeds : undefined,
      uses: Object.fromEntries(Object.entries(uses).filter((entry): entry is [string, string] => typeof entry[1] === "string")),
    },
  };
}

export async function readIntake(id: string) {
  const raw = await readJson(`${id}.json`);
  return raw ? cleanIntake(raw) : null;
}

async function writeIntake(id: string, record: IntakeRecord) {
  await writeJson(`${id}.json`, record);
}

async function applyAnswers(patient: Patient, answers: IntakeAnswers) {
  const current = await readConsult(patient.id);
  const doctor = current?.doctor ?? (await readDoctorSave());
  const consult: Record<string, unknown> = { ...(current?.consult ?? {}) };
  const confirmed: Record<string, boolean> = {};
  if (answers.age) {
    consult.age = answers.age;
    consult.under18 = Number(answers.age) < 18;
    confirmed.age = false;
  }
  if (patient.sex === "Female" && answers.pregnant !== undefined) {
    consult.pregnant = answers.pregnant;
    confirmed.pregnant = false;
  }
  if (answers.allergies) {
    consult.allergies = answers.allergies;
    confirmed.allergies = false;
  }
  if (answers.currentMeds) {
    consult.currentMeds = answers.currentMeds;
    confirmed.currentMeds = false;
  }
  if (answers.uses) {
    consult.uses = { ...asRecord(consult.uses), ...answers.uses };
    confirmed.routine = false;
    for (const id of Object.keys(answers.uses)) confirmed[`use:${id}`] = false;
  }
  consult.notConfirmed = { ...asRecord(consult.notConfirmed), ...confirmed };
  const baseSavedAt = current?.savedAt ?? 0;
  const first = await writeConsult(patient.id, consult, doctor, baseSavedAt);
  if (first.ok) return first;
  const latest = await readConsult(patient.id);
  if (!latest) return first;
  const merged = { ...latest.consult, ...consult, uses: { ...asRecord(latest.consult.uses), ...asRecord(consult.uses) } };
  return writeConsult(patient.id, merged, latest.doctor, latest.savedAt);
}

export async function patientByPhone(phone: string) {
  const patients = await loadPatients();
  return patients.find((patient) => samePhone(patient.phoneDigits, phone) || samePhone(patient.phone, phone)) ?? null;
}

export async function askIntake(patient: Patient) {
  if (!whatsappConfigured()) return { ok: false as const, error: "WhatsApp Cloud API is not connected yet." };
  const current = (await readIntake(patient.id)) ?? emptyIntake();
  const windowOpen = current.lastInboundAt > 0 && Date.now() - current.lastInboundAt < WINDOW_MS;
  const sent = windowOpen
    ? await sendWhatsAppText(patient.phoneDigits, intakeQuestions(patient))
    : await sendIntakeTemplate(patient.phoneDigits, patient.shortName);
  if (!sent.ok) return sent;
  const next: IntakeRecord = {
    ...current,
    status: "asked",
    askedAt: Date.now(),
    questionsSentAt: windowOpen ? Date.now() : current.questionsSentAt,
  };
  await writeIntake(patient.id, next);
  return { ok: true as const, intake: next, windowOpen };
}

export async function handleInboundMessage(from: string, messageId: string, text: string) {
  const patient = await patientByPhone(from);
  if (!patient || !text.trim()) return { ok: true as const, ignored: true };
  const current = (await readIntake(patient.id)) ?? emptyIntake();
  if (messageId && current.messageIds.includes(messageId)) return { ok: true as const, ignored: true };

  const replies = [...current.replies, text.trim()].slice(-20);
  const answers = parseIntake(replies.join("\n"), patient);
  const filled = intakeLooksFilled(answers);
  const next: IntakeRecord = {
    ...current,
    lastInboundAt: Date.now(),
    replies,
    messageIds: messageId ? [...current.messageIds, messageId].slice(-40) : current.messageIds,
    answers: filled ? answers : current.answers,
    status: filled ? "received" : "waiting",
    receivedAt: filled ? Date.now() : current.receivedAt,
  };

  if (filled) {
    await applyAnswers(patient, answers);
    await writeIntake(patient.id, next);
    if (whatsappConfigured()) {
      await sendWhatsAppText(patient.phoneDigits, "Thanks. We have your details for the consult.");
    }
    return { ok: true as const, filled: true, patientId: patient.id };
  }

  await writeIntake(patient.id, next);
  if (whatsappConfigured() && !next.questionsSentAt) {
    const sent = await sendWhatsAppText(patient.phoneDigits, intakeQuestions(patient));
    if (sent.ok) {
      next.questionsSentAt = Date.now();
      next.status = "waiting";
      await writeIntake(patient.id, next);
    }
  }
  return { ok: true as const, filled: false, patientId: patient.id };
}
