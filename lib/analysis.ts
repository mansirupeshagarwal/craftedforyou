import "server-only";
import { CONCERN_IDS, pickMainConcern, readProfile, type ConcernId, type SkinProfile } from "./concerns";
import { fetchAnalysis, fetchSimulation, hautConfigured, startAnalysis, HautError, type Simulation } from "./haut";
import { checkQuality } from "./quality";

/**
 * Demo mode: only when Haut.AI keys are missing AND we're not in production.
 * Lets the whole flow be tried locally without an API account.
 */
export const demoMode = () => !hautConfigured() && process.env.NODE_ENV !== "production";

const DEMO_PREFIX = "demo-";
const DEMO_PROFILE: SkinProfile = {
  scores: { breakouts: 92, pigmentation: 52, evenness: 61, lines: 84, pores: 90, hydration: 66 },
  skinType: "combination",
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isValidBatchId = (id: string) => UUID.test(id) || (demoMode() && id.startsWith(DEMO_PREFIX));

export async function startScan(image: Buffer): Promise<string> {
  if (demoMode()) return `${DEMO_PREFIX}${Date.now()}`;
  return startAnalysis(image);
}

export type ScanState =
  | { state: "pending" }
  | { state: "failed"; message: string }
  | { state: "done"; concern: ConcernId; profile: SkinProfile };

export async function getScan(batchId: string): Promise<ScanState> {
  if (batchId.startsWith(DEMO_PREFIX) && demoMode()) {
    const startedAt = Number(batchId.slice(DEMO_PREFIX.length));
    if (Date.now() - startedAt < 3000) return { state: "pending" };
    return { state: "done", concern: CONCERN_IDS[startedAt % CONCERN_IDS.length], profile: DEMO_PROFILE };
  }

  const outcome = await fetchAnalysis(batchId);
  if (outcome.state !== "done") return outcome;

  // Haut.AI says to retake a photo when its quality score is 50 or below. Check it before using any concern scores.
  const quality = checkQuality(outcome.parameters.quality);
  if (!quality.ok) return { state: "failed", message: quality.message };

  const picked = pickMainConcern(outcome.parameters);
  const profile = readProfile(outcome.parameters);
  if (!picked || !profile) return { state: "failed", message: "We couldn't read your skin in that photo." };
  return { state: "done", concern: picked.concern, profile };
}

/** Optional SkinGPT image for the result card. Never blocks the lead save. */
export async function getSimulation(batchId: string): Promise<Simulation | null> {
  if (batchId.startsWith(DEMO_PREFIX) && demoMode()) return null;
  try {
    return await fetchSimulation(batchId);
  } catch (e) {
    console.error("[skingpt] simulation lookup failed", e);
    return null;
  }
}

export { HautError };
export type { Simulation };
