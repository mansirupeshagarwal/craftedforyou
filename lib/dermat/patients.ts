import { randomBytes } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { z } from "zod";
import { deleteConsult, patchConsult } from "./consults";
import { caseById, type Patient, type Score, type UseNow } from "./data";
import { DermatError } from "./errors";
import { imageFields, readImage, type ImagePayload } from "./images";
import { deleteFile, deleteFolder, LOCAL_ROOT, localStoreReady, saveFile } from "./store";
import { samePhone } from "./whatsapp";

const LOCAL_FILE = path.join(LOCAL_ROOT, "patients.json");
const BLOB_PATH = "dermat/patients.json";
const FILE_URL = "/api/dermat/file?p=";
const CACHE_MS = 5_000;

const text = (max: number) => z.string().trim().max(max);
const required = (max: number) => z.string().trim().min(1).max(max);

const scoreSchema = z.object({
  key: z.string().regex(/^[a-z0-9-]{1,60}$/).describe("Short lowercase key, for example acne or dark-spots."),
  label: required(120),
  score: z.number().min(0).max(100).describe("Out of 100. Lower means more concern."),
  severity: text(60).default(""),
  note: text(300).default(""),
});

const patientFields = {
  name: required(120),
  phone: required(30).describe("With country code. A 10-digit number is treated as Indian."),
  sex: z.enum(["Female", "Male"]).describe("Printed on the prescription sheet. Ask if it is not known."),
  caseId: z
    .enum(["A1", "A2", "A3", "P1", "P2", "P3", "M1", "M2", "M3"])
    .describe("First sort for the doctor to check. A acne, P pigmentation, M acne marks. 1 mild, 2 moderate, 3 doctor-led."),
  scores: z.array(scoreSchema).min(1).max(20).describe("All scores from the latest scan."),
  scanDate: required(60).describe("Date of the latest scan, for example 23 Dec 2026."),
  skinType: text(80),
  callLabel: text(120).describe("Call time in India."),
  notes: z.array(text(500)).max(20).describe("Notes for the doctor."),
};

export const createPatientSchema = z.object({
  ...patientFields,
  skinType: patientFields.skinType.default("Skin type not recorded"),
  callLabel: patientFields.callLabel.optional(),
  notes: patientFields.notes.default([]),
  ...imageFields,
});

export const editPatientSchema = z.object({ ...z.object(patientFields).partial().shape, ...imageFields });

const productFields = {
  label: required(120).describe("Product type, for example Face wash or Sunscreen."),
  name: required(160).describe("Full product name."),
  purpose: text(300).describe("What the product is for."),
  whenUsed: z.enum(["morning", "night", "both"]),
  rating: z.number().int().min(1).max(5).describe("How well it suits this patient. 5 is best."),
  ratingReason: required(500).describe("Why it got this rating."),
  recommendReplace: z.boolean().describe("True to suggest replacing it, false to suggest keeping it."),
  detail: text(300).describe("Other facts about the product. Do not put the rating here."),
};

export const addProductSchema = z
  .object({
    ...z.object(productFields).partial().shape,
    label: productFields.label,
    name: productFields.name,
    ...imageFields,
  })
  .refine((item) => item.rating === undefined || item.ratingReason, { path: ["ratingReason"], message: "Give a reason with every rating" });

export const editProductSchema = z.object({ ...z.object(productFields).partial().shape, ...imageFields });

export type RatedBy = "Claude" | "Doctor";

/* ---------- Storage ---------- */

async function readStored(): Promise<{ patients: Patient[]; etag?: string; local: boolean }> {
  if (await localStoreReady()) {
    return { patients: JSON.parse(await readFile(LOCAL_FILE, "utf8")) as Patient[], local: true };
  }
  // Compressed reads return a weak tag (W/"..."), but ifMatch only accepts the strong one.
  // Errors must surface here. Treating a failed read as an empty list would let the next save erase every patient.
  const blob = await get(BLOB_PATH, { access: "private", useCache: false });
  if (!blob) return { patients: [], local: false };
  if (blob.statusCode !== 200) throw new Error(`Unexpected patient list status ${blob.statusCode}`);
  return { patients: JSON.parse(await new Response(blob.stream).text()) as Patient[], etag: blob.blob.etag.replace(/^W\//, ""), local: false };
}

let cached: { patients: Patient[]; at: number } | null = null;
let queue: Promise<unknown> = Promise.resolve();

/** Applies one change to the latest list, and retries if another server saved in between. */
function mutatePatients<T>(change: (patients: Patient[]) => { patients: Patient[]; result: T }): Promise<T> {
  const run = async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const current = await readStored();
      const next = change(current.patients);
      const body = JSON.stringify(next.patients, null, 2);
      if (current.local) {
        await writeFile(`${LOCAL_FILE}.tmp`, body, "utf8");
        await rename(`${LOCAL_FILE}.tmp`, LOCAL_FILE);
      } else {
        try {
          await put(BLOB_PATH, body, {
            access: "private",
            addRandomSuffix: false,
            contentType: "application/json",
            cacheControlMaxAge: 60,
            ...(current.etag ? { ifMatch: current.etag } : { allowOverwrite: false }),
          });
        } catch (error) {
          if (!(error instanceof BlobPreconditionFailedError)) throw error;
          console.warn(`Patient list changed during save, attempt ${attempt + 1}`, error.message);
          continue;
        }
      }
      cached = { patients: next.patients, at: Date.now() };
      return next.result;
    }
    throw new DermatError("Someone else is saving right now. Try again.", 409);
  };
  const result = queue.then(run, run);
  queue = result.catch(() => undefined);
  return result;
}

export async function loadPatients() {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.patients;
  const { patients } = await readStored();
  cached = { patients, at: Date.now() };
  return patients;
}

export async function patientById(id: string) {
  return (await loadPatients()).find((patient) => patient.id === id);
}

export async function homePatients() {
  return [...(await loadPatients())].sort((a, b) => a.callSort - b.callSort || a.name.localeCompare(b.name));
}

/* ---------- Helpers ---------- */

const randomId = (prefix: string, bytes: number) => `${prefix}-${randomBytes(bytes).toString("hex")}`;

function readPhone(phone: string) {
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length < 10 || digits.length > 15) throw new DermatError("phone must have 10 to 15 digits.");
  return digits.length === 10 ? `91${digits}` : digits;
}

function assertPhoneFree(patients: Patient[], digits: string, exceptId?: string) {
  const match = patients.find((patient) => patient.id !== exceptId && samePhone(patient.phoneDigits, digits));
  if (match) throw new DermatError(`This phone number already belongs to ${match.name} (${match.id}).`, 409);
}

const lowestScores = (scores: Score[]) =>
  [...scores]
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
    .map(({ label, score }) => ({ label, score }));

async function requirePatient(id: string) {
  const patient = await patientById(id);
  if (!patient) throw new DermatError("Unknown patient.", 404);
  return patient;
}

function changePatient<T>(id: string, change: (patient: Patient, all: Patient[]) => { patient: Patient; result: T }) {
  return mutatePatients((patients) => {
    const index = patients.findIndex((patient) => patient.id === id);
    if (index < 0) throw new DermatError("Unknown patient.", 404);
    const next = change(patients[index], patients);
    return { patients: patients.map((patient, i) => (i === index ? next.patient : patient)), result: next.result };
  });
}

/** Saves a photo, runs the change, and removes the photo again if the change fails. */
async function withPhoto<T>(patientId: string, image: ImagePayload | null, change: (rel?: string) => Promise<T>) {
  if (!image) return change();
  const rel = `uploads/${patientId}/${randomBytes(12).toString("hex")}${image.ext}`;
  await saveFile(rel, image.bytes, image.mime);
  try {
    return await change(rel);
  } catch (error) {
    await deleteFile(rel).catch(() => undefined);
    throw error;
  }
}

async function removeProductPhoto(url?: string) {
  if (!url?.startsWith(`${FILE_URL}uploads/`)) return;
  await deleteFile(url.slice(FILE_URL.length)).catch((error) => console.error("Could not delete old product photo", error));
}

/* ---------- Patients ---------- */

export async function createPatient(input: unknown) {
  const data = createPatientSchema.parse(input);
  const phoneDigits = readPhone(data.phone);
  assertPhoneFree(await loadPatients(), phoneDigits);
  const id = randomId("pt", 12);
  const caseInfo = caseById(data.caseId);

  return withPhoto(id, await readImage(data), (photo) =>
    mutatePatients((patients) => {
      assertPhoneFree(patients, phoneDigits);
      const patient: Patient = {
        id,
        name: data.name,
        shortName: data.name.split(/\s+/)[0],
        sex: data.sex,
        ageBand: "",
        skinType: data.skinType,
        phone: data.phone,
        phoneDigits,
        scanned: data.scanDate,
        callLabel: data.callLabel || null,
        callSort: 999,
        homeLine: `${caseInfo.label}, ${data.skinType}`,
        lowest: lowestScores(data.scores),
        prompts: [],
        firstSort: caseInfo.firstNote,
        caseId: data.caseId,
        caseLabel: caseInfo.label,
        usesNow: [],
        usesNote: "",
        morning: [],
        night: [],
        notes: data.notes,
        hautIntro: `Scores from the scan on ${data.scanDate}.`,
        scores: data.scores,
        hautImages: false,
        noConcern: "",
        photo: photo ?? "",
      };
      return { patients: [...patients, patient], result: patient };
    }),
  );
}

export async function editPatient(id: string, input: unknown) {
  const data = editPatientSchema.parse(input);
  await requirePatient(id);
  const phoneDigits = data.phone ? readPhone(data.phone) : undefined;

  return withPhoto(id, await readImage(data), (photo) =>
    changePatient(id, (current, all) => {
      const patient = { ...current };
      if (data.name) {
        patient.name = data.name;
        patient.shortName = data.name.split(/\s+/)[0];
      }
      if (data.phone && phoneDigits) {
        assertPhoneFree(all, phoneDigits, id);
        patient.phone = data.phone;
        patient.phoneDigits = phoneDigits;
      }
      if (data.sex) patient.sex = data.sex;
      if (data.skinType !== undefined) patient.skinType = data.skinType;
      if (data.callLabel !== undefined) patient.callLabel = data.callLabel || null;
      if (data.notes) patient.notes = data.notes;
      if (data.caseId) {
        patient.caseId = data.caseId;
        patient.caseLabel = caseById(data.caseId).label;
        patient.firstSort = caseById(data.caseId).firstNote;
      }
      if (data.caseId || data.skinType !== undefined) patient.homeLine = `${patient.caseLabel}, ${patient.skinType}`;
      if (photo) {
        const earlier = current.scans?.length ? current.scans : current.photo ? [{ label: current.scanned, photo: current.photo }] : [];
        patient.scans = [...earlier, { label: data.scanDate ?? current.scanned, photo }];
        patient.photo = photo;
      }
      if (data.scanDate) patient.scanned = data.scanDate;
      if (data.scores) {
        patient.scores = data.scores;
        patient.lowest = lowestScores(data.scores);
        // The stored overlays belong to the earlier scan.
        patient.hautImages = false;
        patient.hautIntro = `Scores from the scan on ${patient.scanned}.`;
      }
      return { patient, result: patient };
    }),
  );
}

export async function deletePatient(id: string, confirmName: unknown) {
  const patient = await mutatePatients((patients) => {
    const match = patients.find((item) => item.id === id);
    if (!match) throw new DermatError("Unknown patient.", 404);
    if (typeof confirmName !== "string" || confirmName.trim() !== match.name) {
      throw new DermatError("confirmName must exactly match the patient's full name.");
    }
    return { patients: patients.filter((item) => item.id !== id), result: match };
  });
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)) throw new Error("Unsafe patient ID");
  const results = await Promise.allSettled([
    deleteConsult(id),
    deleteFile(`intake/${id}.json`),
    deleteFolder(`uploads/${id}`),
    deleteFolder(id),
  ]);
  const failed = results.filter((item) => item.status === "rejected");
  if (failed.length) {
    console.error("Patient removed but some files remain", id, failed);
    throw new DermatError("The patient was removed from the panel, but some of their files could not be deleted from storage.", 500);
  }
  return { id: patient.id, name: patient.name };
}

/* ---------- Products ---------- */

export async function getProduct(patientId: string, productId: string) {
  const product = (await requirePatient(patientId)).usesNow.find((item) => item.id === productId);
  if (!product) throw new DermatError("Unknown product.", 404);
  return product;
}

export async function addProduct(patientId: string, input: unknown, ratedBy: RatedBy = "Claude", upload?: ImagePayload) {
  const { imageBase64, imageUrl, ...data } = addProductSchema.parse(input);
  await requirePatient(patientId);
  return withPhoto(patientId, upload ?? (await readImage({ imageBase64, imageUrl })), (photo) =>
    changePatient(patientId, (patient) => {
      if (patient.usesNow.length >= 30) throw new DermatError("This patient already has 30 products.");
      const product: UseNow = {
        id: randomId("pr", 8),
        ...data,
        ...(data.rating !== undefined ? { ratedBy } : {}),
        ...(photo ? { image: `${FILE_URL}${photo}` } : {}),
      };
      return { patient: { ...patient, usesNow: [...patient.usesNow, product] }, result: product };
    }),
  );
}

export async function editProduct(patientId: string, productId: string, input: unknown, ratedBy: RatedBy = "Claude") {
  const { imageBase64, imageUrl, ...data } = editProductSchema.parse(input);
  const before = await getProduct(patientId, productId);
  const rerated = data.rating !== undefined || data.ratingReason !== undefined || data.recommendReplace !== undefined;
  const product = await withPhoto(patientId, await readImage({ imageBase64, imageUrl }), (photo) =>
    changePatient(patientId, (patient) => {
      const current = patient.usesNow.find((item) => item.id === productId);
      if (!current) throw new DermatError("Unknown product.", 404);
      if (data.rating !== undefined && data.rating !== current.rating && !data.ratingReason) {
        throw new DermatError("Give a ratingReason when the rating changes.");
      }
      const next: UseNow = {
        ...current,
        ...data,
        ...(rerated ? { ratedBy } : {}),
        ...(photo ? { image: `${FILE_URL}${photo}` } : {}),
      };
      return { patient: { ...patient, usesNow: patient.usesNow.map((item) => (item.id === productId ? next : item)) }, result: next };
    }),
  );
  if (product.image !== before.image) await removeProductPhoto(before.image);
  if (data.name && data.name !== before.name) {
    const name = data.name;
    // The panel shows the saved routine text, so keep it in step unless someone rewrote it.
    await patchConsult(patientId, (consult) => {
      const uses = (consult.uses ?? {}) as Record<string, string>;
      return uses[productId] === before.name ? { ...consult, uses: { ...uses, [productId]: name } } : null;
    });
  }
  return product;
}

export async function deleteProduct(patientId: string, productId: string) {
  const product = await changePatient(patientId, (patient) => {
    const match = patient.usesNow.find((item) => item.id === productId);
    if (!match) throw new DermatError("Unknown product.", 404);
    return { patient: { ...patient, usesNow: patient.usesNow.filter((item) => item.id !== productId) }, result: match };
  });
  await removeProductPhoto(product.image);
  await patchConsult(patientId, (consult) => {
    const uses = { ...((consult.uses ?? {}) as Record<string, string>) };
    if (!(productId in uses)) return null;
    delete uses[productId];
    return { ...consult, uses };
  });
  return { id: product.id, name: product.name };
}
