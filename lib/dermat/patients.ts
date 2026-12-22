import { readFile } from "node:fs/promises";
import path from "node:path";
import { get } from "@vercel/blob";
import type { Patient } from "./data";

const LOCAL_FILE = path.join(process.cwd(), "private", "dermat", "patients.json");
const BLOB_PATH = "dermat/patients.json";

async function readLocalPatients() {
  try {
    const raw = await readFile(LOCAL_FILE, "utf8");
    return JSON.parse(raw) as Patient[];
  } catch {
    return null;
  }
}

async function readBlobPatients() {
  const blob = await get(BLOB_PATH, { access: "private", useCache: false });
  if (!blob || blob.statusCode !== 200 || !blob.stream) return [];
  const raw = await new Response(blob.stream).text();
  return JSON.parse(raw) as Patient[];
}

let cachedPatients: Patient[] | null = null;
let cachedAt = 0;

export async function loadPatients() {
  if (cachedPatients && Date.now() - cachedAt < 60_000) return cachedPatients;
  const patients = (await readLocalPatients()) ?? (await readBlobPatients());
  cachedPatients = patients;
  cachedAt = Date.now();
  return patients;
}

export async function patientById(id: string) {
  const patients = await loadPatients();
  return patients.find((patient) => patient.id === id);
}

export async function homePatients() {
  const patients = await loadPatients();
  return [...patients].sort((a, b) => a.callSort - b.callSort || a.name.localeCompare(b.name));
}

export const PATIENT_IDS = ["pavneet", "aman", "sandhya", "devanshi"] as const;
