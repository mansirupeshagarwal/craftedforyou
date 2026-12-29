import "server-only";
import { randomUUID } from "node:crypto";

const BASE = "https://saas.haut.ai";

export class HautError extends Error {
  constructor(message: string, public status = 502) {
    super(message);
  }
}

function config() {
  const token = process.env.HAUT_API_TOKEN;
  const companyId = process.env.HAUT_COMPANY_ID;
  const datasetId = process.env.HAUT_DATASET_ID;
  return token && companyId && datasetId ? { token, companyId, datasetId } : null;
}

export const hautConfigured = () => config() !== null;

async function haut<T>(path: string, init: RequestInit = {}): Promise<T> {
  const cfg = config();
  if (!cfg) throw new HautError("Haut.AI is not configured", 503);

  const res = await fetch(`${BASE}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      ...init.headers,
    },
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error(`[haut] ${init.method ?? "GET"} ${path} -> ${res.status} ${detail.slice(0, 300)}`);
    throw new HautError(`Haut.AI request failed (${res.status})`, res.status === 404 ? 404 : 502);
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : {}) as T;
}

type SignedUrl = {
  url: string;
  method: string;
  headers: Record<string, string>;
};

/** Upload one front-facing selfie and start analysis. Returns the batch id to poll. */
export async function startAnalysis(image: Buffer): Promise<string> {
  const { companyId, datasetId } = config() ?? (() => { throw new HautError("Haut.AI is not configured", 503); })();

  // 1. Anonymous subject. No phone number or personal data is sent to Haut.AI.
  const subject = await haut<{ id: string }>(`/api/v1/companies/${companyId}/datasets/${datasetId}/subjects/`, {
    method: "POST",
    body: JSON.stringify({ name: `web-${randomUUID()}` }),
  });

  // 2. Ask for a signed upload URL.
  const upload = await haut<{ front: SignedUrl; image_batch_id: string }>(
    `/api/v3/companies/${companyId}/subjects/${subject.id}/upload/`,
    { method: "POST", body: JSON.stringify({ front: "front.jpg" }) },
  );

  // 3. PUT the file straight to storage with exactly the headers Haut.AI returned.
  const put = await fetch(upload.front.url, {
    method: upload.front.method || "PUT",
    headers: upload.front.headers,
    body: new Uint8Array(image),
  });
  if (!put.ok) {
    console.error(`[haut] storage upload -> ${put.status} ${(await put.text()).slice(0, 300)}`);
    throw new HautError("Image upload failed");
  }

  // 4. Tell Haut.AI the batch is ready.
  await haut(`/api/v3/companies/${companyId}/batches/${upload.image_batch_id}/compute/`, {
    method: "POST",
    body: "{}",
  });

  return upload.image_batch_id;
}

export type HautParameters = Record<
  string,
  {
    score?: unknown;
    error?: unknown;
    classification?: unknown;
    age?: unknown;
    eyes_age?: unknown;
    value?: unknown;
    masks?: { front?: { original?: unknown } };
  } | undefined
>;

/** SkinGPT effect shown on the result card: "UnfilterYou Routine: 4/8/12 weeks". */
const SKINGPT_EFFECT_ID = process.env.HAUT_SKINGPT_EFFECT_ID ?? "eff_2jXfYqp3n6liPKYR";
const SHOW_WEEKS = 8;

type GeneratedImage = {
  status?: string;
  url?: string;
  effect_id?: string;
  effect_variant?: { title?: unknown };
  meta?: { prompt?: { name?: unknown } };
};

export type SimulationLevel = { url: string; label: string; weeks: number };
export type Simulation = { url: string; label: string; levels?: SimulationLevel[] };

/**
 * The user's face after the routine from SkinGPT.
 * Returns null if SkinGPT hasn't finished or isn't enabled, so the result still shows without it.
 */
export async function fetchSimulation(batchId: string): Promise<Simulation | null> {
  const { companyId } = config() ?? (() => { throw new HautError("Haut.AI is not configured", 503); })();

  const data = await haut<{ skingpt?: { generated_images?: GeneratedImage[] | null } | null }>(
    `/api/v4/companies/${companyId}/batches/${batchId}/results/?include_pending_images=true`,
  );

  const ready = (data.skingpt?.generated_images ?? []).filter(
    (img): img is GeneratedImage & { url: string } =>
      img.status === "ready" && typeof img.url === "string" && (!img.effect_id || img.effect_id === SKINGPT_EFFECT_ID),
  );

  const weeks = (img: GeneratedImage) => {
    const name =
      (typeof img.effect_variant?.title === "string" ? img.effect_variant.title : "") ||
      (typeof img.meta?.prompt?.name === "string" ? img.meta.prompt.name : "");
    return Number(name.match(/(\d+)\s*week/i)?.[1] ?? NaN);
  };

  const levels: SimulationLevel[] = ready
    .map((img) => ({ url: img.url, weeks: weeks(img), label: `${weeks(img)} weeks` }))
    .filter((l) => !Number.isNaN(l.weeks))
    .sort((a, b) => a.weeks - b.weeks);

  const chosen = levels.find((l) => l.weeks === SHOW_WEEKS) ?? levels[levels.length - 1];
  if (!chosen) return null;

  return { url: chosen.url, label: `After ${chosen.weeks} weeks of your routine`, levels };
}

export type HautOutcome =
  | { state: "pending" }
  | { state: "failed"; message: string }
  | { state: "done"; parameters: HautParameters };

export async function fetchAnalysis(batchId: string): Promise<HautOutcome> {
  const { companyId } = config() ?? (() => { throw new HautError("Haut.AI is not configured", 503); })();

  let data: {
    face_skin_analysis_3?: {
      parameters?: HautParameters;
      all_algorithms_calculated?: boolean;
      detection_errors?: Record<string, unknown> | null;
    } | null;
  };

  try {
    data = await haut(`/api/v4/companies/${companyId}/batches/${batchId}/results/`);
  } catch (e) {
    // Results can 404 for a moment right after compute is triggered.
    if (e instanceof HautError && e.status === 404) return { state: "pending" };
    throw e;
  }

  const fsa = data.face_skin_analysis_3;
  if (!fsa || !fsa.all_algorithms_calculated) return { state: "pending" };

  const hasParams = fsa.parameters && Object.keys(fsa.parameters).length > 0;
  if (!hasParams) {
    return { state: "failed", message: "We couldn't read your face in that photo." };
  }

  return { state: "done", parameters: fsa.parameters! };
}

export type HautSubjectSummary = {
  id: string;
  name: string;
  phone: string | null;
  createdAt: string;
  biologicalSex: string | null;
};

type RawSubject = {
  id?: string;
  name?: string;
  creation_time?: string;
  biological_sex?: string | { name?: string; tech_name?: string } | null;
  meta?: unknown;
};

type RawBatch = {
  id?: string;
  creation_time?: string;
  images?: { id?: string; side_tech_name?: string; side_name?: string }[];
};

function unwrapList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const rec = data as { results?: unknown; items?: unknown };
    if (Array.isArray(rec.results)) return rec.results as T[];
    if (Array.isArray(rec.items)) return rec.items as T[];
  }
  return [];
}

function normalizeSex(raw: RawSubject["biological_sex"]) {
  const value = typeof raw === "string" ? raw : raw?.name ?? raw?.tech_name ?? null;
  if (!value) return null;
  const lower = value.toLowerCase();
  if (lower.includes("female")) return "Female";
  if (lower.includes("male")) return "Male";
  return value;
}

/** Reads a named field from subject metadata, when the subject carries one. */
function metaString(meta: unknown, keys: string[]) {
  if (!meta || typeof meta !== "object") return null;
  const rec = meta as Record<string, unknown>;
  for (const key of keys) {
    for (const [name, value] of Object.entries(rec)) {
      if (name.toLowerCase() === key && typeof value === "string" && value.trim()) return value.trim();
    }
  }
  return null;
}

let skaiadminDatasetId: string | null = null;

/** The skaiadmin dataset (`abp_test`) by name; falls back to the configured dataset. */
async function resolveSkaiadminDatasetId() {
  if (skaiadminDatasetId) return skaiadminDatasetId;
  const cfg = config() ?? (() => { throw new HautError("Haut.AI is not configured", 503); })();
  const fromEnv = process.env.HAUT_ABP_DATASET_ID?.trim();
  if (fromEnv) {
    skaiadminDatasetId = fromEnv;
    return fromEnv;
  }
  try {
    const data = await haut<unknown>(`/api/v1/companies/${cfg.companyId}/datasets/?limit=100`);
    const found = unwrapList<{ id?: string; name?: string }>(data).find((item) => item.name === "abp_test" && item.id);
    skaiadminDatasetId = found?.id ?? cfg.datasetId;
  } catch {
    skaiadminDatasetId = cfg.datasetId;
  }
  return skaiadminDatasetId;
}

/**
 * Lists recent subjects from the skaiadmin (`abp_test`) dataset, newest first.
 * An optional query matches name, phone (when stored), scan date, sex, or ID.
 */
export async function listHautSubjects(query = ""): Promise<HautSubjectSummary[]> {
  const { companyId } = config() ?? (() => { throw new HautError("Haut.AI is not configured", 503); })();
  const datasetId = await resolveSkaiadminDatasetId();
  const needle = query.trim().toLowerCase();
  const maxPages = needle ? 10 : 4;
  const out: HautSubjectSummary[] = [];
  let url: string | null = `${BASE}/api/v1/companies/${companyId}/datasets/${datasetId}/subjects/?ordering=-creation_time`;

  for (let page = 0; url && page < maxPages; page += 1) {
    const data = (await haut<unknown>(url.startsWith(BASE) ? url.slice(BASE.length) : url)) as { next?: unknown };
    for (const item of unwrapList<RawSubject>(data)) {
      if (!item.id) continue;
      const phone = metaString(item.meta, ["phone", "mobile", "phone_number", "whatsapp"]);
      const summary: HautSubjectSummary = {
        id: item.id,
        name: metaString(item.meta, ["name", "full_name", "patient_name"]) ?? (item.name || "Unnamed scan").trim(),
        phone,
        createdAt: item.creation_time ?? "",
        biologicalSex: normalizeSex(item.biological_sex),
      };
      const haystack = [summary.name, summary.phone ?? "", summary.createdAt, summary.biologicalSex ?? "", summary.id]
        .join(" ")
        .toLowerCase();
      if (!needle || haystack.includes(needle)) out.push(summary);
    }
    if (needle && out.length >= 30) break;
    url = typeof data.next === "string" && data.next ? data.next : null;
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

const DERMAT_METRICS: { param: string; key: string; label: string }[] = [
  { param: "uniformness", key: "evenness", label: "Evenness" },
  { param: "pigmentation", key: "pigmentation", label: "Pigmentation" },
  { param: "breakouts", key: "breakouts", label: "Breakouts" },
  { param: "pores", key: "pores", label: "Pores" },
  { param: "redness", key: "redness", label: "Redness" },
  { param: "dark_circles", key: "dark-circles", label: "Dark circles" },
  { param: "puffiness", key: "puffiness", label: "Puffiness" },
  { param: "lines", key: "lines", label: "Lines" },
  { param: "sagging", key: "firmness", label: "Firmness" },
];

function scoreSeverity(score: number) {
  if (score <= 40) return "Needs care";
  if (score <= 65) return "Fair";
  if (score <= 80) return "Good";
  return "Excellent";
}

/** Fetches the latest scan photo, skin type, and dermat scores for a Haut.AI subject. */
export async function fetchHautSubjectProfile(subjectId: string) {
  const { companyId } = config() ?? (() => { throw new HautError("Haut.AI is not configured", 503); })();
  const datasetId = await resolveSkaiadminDatasetId();
  const batchData = await haut<unknown>(`/api/v1/companies/${companyId}/datasets/${datasetId}/subjects/${encodeURIComponent(subjectId)}/batches/`);
  const batches = unwrapList<RawBatch>(batchData).sort((a, b) => (b.creation_time ?? "").localeCompare(a.creation_time ?? ""));
  const latest = batches[0];
  if (!latest?.id) throw new HautError("This profile has no scans yet.", 404);

  const front = latest.images?.find((img) => /front/i.test(img.side_tech_name ?? img.side_name ?? "")) ?? latest.images?.[0];

  const result = await haut<{
    face_skin_analysis_3?: { parameters?: Record<string, Record<string, unknown> | undefined> } | null;
  }>(`/api/v4/companies/${companyId}/batches/${latest.id}/results/`);

  const params = result.face_skin_analysis_3?.parameters ?? {};
  const scores = DERMAT_METRICS.flatMap(({ param, key, label }) => {
    const raw = params[param]?.score;
    const num = typeof raw === "number" ? Math.round(raw) : Number.NaN;
    if (!Number.isFinite(num)) return [];
    const clamped = Math.max(0, Math.min(100, num));
    return [{ key, label, score: clamped, severity: scoreSeverity(clamped), note: "" }];
  });

  if (!scores.length) throw new HautError("No finished scores found on the latest scan.", 404);

  const rawSkinType = params.skin_type?.classification ?? params.skin_type?.skin_type ?? params.skin_type?.value ?? params.skin_type?.type;
  const skinType = typeof rawSkinType === "string" && rawSkinType.trim() ? `${rawSkinType.trim()} skin` : "Skin type not recorded";
  // Haut sends UTC without a zone. The clinic works in India time.
  const created = latest.creation_time ? new Date(`${latest.creation_time.replace(" ", "T").replace(/Z$/, "")}Z`) : null;
  if (!created || Number.isNaN(created.getTime())) throw new HautError("This scan has no readable date.");
  const scanDate = created.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

  return { scanDate, skinType, scores, photoId: front?.id };
}

/** Downloads a scan photo. Haut's image links need the API token, so they can't be used as plain URLs. */
export async function fetchHautPhoto(imageId: string): Promise<string> {
  const cfg = config() ?? (() => { throw new HautError("Haut.AI is not configured", 503); })();
  const res = await fetch(`${BASE}/images/800x1200/${encodeURIComponent(imageId)}.jpg`, {
    cache: "no-store",
    headers: { Authorization: `Bearer ${cfg.token}` },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    console.error(`[haut] photo ${imageId} -> ${res.status}`);
    throw new HautError(`Could not download the scan photo (${res.status}). Nothing was saved.`);
  }
  return Buffer.from(await res.arrayBuffer()).toString("base64");
}
