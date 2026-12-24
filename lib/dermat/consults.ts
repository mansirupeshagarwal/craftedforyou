import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, put } from "@vercel/blob";
import { deleteFile } from "./store";

const LOCAL_DIR = path.join(process.cwd(), "private", "dermat", "consults");
const BLOB_DIR = "dermat/consults";

export type DoctorSave = {
  doctorName: string;
  regNo: string;
  signature: string;
};

export type ConsultRecord = {
  savedAt: number;
  consult: Record<string, unknown>;
  doctor: DoctorSave;
};

function isPatientId(id: string): boolean {
  return /^[a-z0-9][a-z0-9-]{0,63}$/.test(id);
}

function clip(value: unknown, max: number) {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function cleanDoctor(value: unknown): DoctorSave {
  const doctor = asRecord(value);
  return {
    doctorName: clip(doctor.doctorName, 120),
    regNo: clip(doctor.regNo, 80),
    signature: clip(doctor.signature, 400_000),
  };
}

export function cleanConsult(value: unknown) {
  const consult = asRecord(value);
  const uses = asRecord(consult.uses);
  const rx = asRecord(consult.rx);
  const doses = asRecord(consult.doses);
  const cleaned: Record<string, unknown> = {
    ...consult,
    age: clip(consult.age, 3),
    allergies: clip(consult.allergies, 2000),
    currentMeds: clip(consult.currentMeds, 2000),
    consultNotes: clip(consult.consultNotes, 8000),
    doctorNotes: clip(consult.doctorNotes, 8000),
    extraMed: clip(consult.extraMed, 500),
    note: clip(consult.note, 4000),
    callTime: clip(consult.callTime, 120),
    followUp: clip(consult.followUp, 20),
    date: clip(consult.date, 20),
    doctorName: clip(consult.doctorName, 120),
    regNo: clip(consult.regNo, 80),
    signature: clip(consult.signature, 400_000),
    uses: Object.fromEntries(Object.entries(uses).map(([key, item]) => [key.slice(0, 40), clip(item, 500)])),
    doses: Object.fromEntries(Object.entries(doses).map(([key, item]) => [key.slice(0, 40), clip(item, 200)])),
    rx: Object.fromEntries(
      Object.entries(rx).map(([key, item]) => {
        const line = asRecord(item);
        return [key.slice(0, 40), { dose: clip(line.dose, 200), frequency: clip(line.frequency, 200), days: clip(line.days, 80) }];
      }),
    ),
    notConfirmed: Object.fromEntries(
      Object.entries(asRecord(consult.notConfirmed)).filter(([key, item]) => key.length <= 60 && typeof item === "boolean"),
    ),
    rxPhoto: clip(consult.rxPhoto, 400),
    generalInstructions: clip(consult.generalInstructions, 2000),
    useImages: Object.fromEntries(
      Object.entries(asRecord(consult.useImages)).map(([key, item]) => [key.slice(0, 60), clip(item, 400)]),
    ),
    extraUses: Array.isArray(consult.extraUses)
      ? consult.extraUses.slice(0, 30).map((item) => {
          const row = asRecord(item);
          return {
            id: clip(row.id, 60),
            label: clip(row.label, 120),
            name: clip(row.name, 200),
            image: clip(row.image, 400),
          };
        })
      : [],
    rxItems: Array.isArray(consult.rxItems)
      ? consult.rxItems.slice(0, 30).map((item) => {
          const row = asRecord(item);
          return {
            id: clip(row.id, 60),
            name: clip(row.name, 200),
            when: clip(row.when, 80),
            duration: clip(row.duration, 80),
            instructions: clip(row.instructions, 500),
            image: clip(row.image, 400),
          };
        })
      : [],
  };
  // A field nobody has saved stays absent, so the panel can use its own default.
  return Object.fromEntries(Object.entries(cleaned).filter(([key]) => key in consult));
}

async function localStoreReady() {
  try {
    await readFile(path.join(process.cwd(), "private", "dermat", "patients.json"), "utf8");
    return true;
  } catch {
    return false;
  }
}

async function readLocalJson(name: string) {
  try {
    return JSON.parse(await readFile(path.join(LOCAL_DIR, name), "utf8")) as unknown;
  } catch {
    return null;
  }
}

async function writeLocalJson(name: string, value: unknown) {
  await mkdir(LOCAL_DIR, { recursive: true });
  await writeFile(path.join(LOCAL_DIR, name), JSON.stringify(value), "utf8");
}

async function readBlobJson(pathname: string) {
  try {
    const blob = await get(pathname, { access: "private", useCache: false });
    if (!blob || blob.statusCode !== 200 || !blob.stream) return null;
    return JSON.parse(await new Response(blob.stream).text()) as unknown;
  } catch {
    return null;
  }
}

async function writeBlobJson(pathname: string, value: unknown) {
  await put(pathname, JSON.stringify(value), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}

async function readJson(name: string) {
  if (await localStoreReady()) return readLocalJson(name);
  return readBlobJson(`${BLOB_DIR}/${name}`);
}

async function writeJson(name: string, value: unknown) {
  if (await localStoreReady()) {
    await writeLocalJson(name, value);
    return;
  }
  await writeBlobJson(`${BLOB_DIR}/${name}`, value);
}

export async function readConsult(id: string): Promise<ConsultRecord | null> {
  if (!isPatientId(id)) return null;
  const raw = asRecord(await readJson(`${id}.json`));
  if (!raw.consult) return null;
  return {
    savedAt: typeof raw.savedAt === "number" ? raw.savedAt : 0,
    consult: cleanConsult(raw.consult),
    doctor: cleanDoctor(raw.doctor),
  };
}

export async function readDoctorSave(): Promise<DoctorSave> {
  return cleanDoctor(await readJson("doctor.json"));
}

export async function writeConsult(id: string, consult: unknown, doctor: unknown, baseSavedAt: number) {
  if (!isPatientId(id)) return { ok: false as const, status: 400, error: "Unknown patient" };
  const current = await readConsult(id);
  if (current && current.savedAt > baseSavedAt) {
    return { ok: false as const, status: 409, error: "Updated on another device", record: current, doctor: await readDoctorSave() };
  }
  const savedAt = Date.now();
  const nextDoctor = cleanDoctor(doctor);
  const record: ConsultRecord = {
    savedAt,
    consult: cleanConsult(consult),
    doctor: nextDoctor,
  };
  await writeJson(`${id}.json`, record);
  await writeJson("doctor.json", nextDoctor);
  return { ok: true as const, record };
}

/**
 * Changes part of a consult and keeps the rest. A failed read stops the save,
 * so a storage error can never replace a prescription with a blank one.
 */
export async function patchConsult(id: string, change: (consult: Record<string, unknown>) => Record<string, unknown> | null) {
  if (!isPatientId(id)) throw new Error("Unsafe patient ID");
  let raw: Record<string, unknown> = {};
  if (await localStoreReady()) {
    try {
      raw = asRecord(JSON.parse(await readFile(path.join(LOCAL_DIR, `${id}.json`), "utf8")));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  } else {
    const blob = await get(`${BLOB_DIR}/${id}.json`, { access: "private", useCache: false });
    if (blob && blob.statusCode !== 200) throw new Error(`Unexpected consult status ${blob.statusCode}`);
    if (blob) raw = asRecord(JSON.parse(await new Response(blob.stream).text()));
  }
  const next = change(cleanConsult(raw.consult));
  if (!next) return;
  const record: ConsultRecord = {
    savedAt: Date.now(),
    consult: cleanConsult(next),
    doctor: raw.doctor ? cleanDoctor(raw.doctor) : await readDoctorSave(),
  };
  await writeJson(`${id}.json`, record);
}

export async function deleteConsult(id: string) {
  if (!isPatientId(id)) throw new Error("Unsafe patient ID");
  await deleteFile(`consults/${id}.json`);
}
