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

export type HautParameters = Record<string, { score?: unknown; error?: unknown } | undefined>;

/** SkinGPT effect shown on the result card: "UnfilterYou Routine: 4/8/12 weeks". */
const SKINGPT_EFFECT_ID = process.env.HAUT_SKINGPT_EFFECT_ID ?? "eff_2jXfYqp3n6liPKYR";
const SHOW_WEEKS = 8;

type GeneratedImage = {
  status?: string;
  url?: string;
  effect_id?: string;
  meta?: { prompt?: { name?: unknown } };
};

export type Simulation = { url: string; label: string };

/**
 * The user's face after the routine at SHOW_WEEKS weeks, from SkinGPT.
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
    const name = typeof img.meta?.prompt?.name === "string" ? img.meta.prompt.name : "";
    return Number(name.match(/(\d+)\s*week/i)?.[1] ?? NaN);
  };

  const exact = ready.find((img) => weeks(img) === SHOW_WEEKS);
  const chosen = exact ?? ready.filter((img) => !Number.isNaN(weeks(img))).sort((a, b) => weeks(b) - weeks(a))[0];
  if (!chosen) return null;

  return { url: chosen.url, label: `After ${weeks(chosen)} weeks of your routine` };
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
