import type { Scores, SkinType } from "./market/engine";

export type ConcernId = "acne" | "pigmentation" | "ageing" | "dullness" | "dark-circles";

export const CONCERN_IDS: ConcernId[] = ["acne", "pigmentation", "ageing", "dullness", "dark-circles"];

/** The scores the routine rules read, by Haut.AI parameter name. */
const ROUTINE_PARAMS: Record<keyof Scores, string> = {
  breakouts: "breakouts",
  pigmentation: "pigmentation",
  evenness: "uniformness",
  lines: "lines",
  pores: "pores",
  hydration: "hydration",
};

export type ReportMetric = {
  key: string;
  name: string;
  score: number;
  mask: string | null;
};

const REPORT_PARAMS: { key: string; name: string }[] = [
  { key: "uniformness", name: "Uniformness" },
  { key: "dark_circles", name: "Dark circles" },
  { key: "redness", name: "Redness" },
  { key: "breakouts", name: "Breakouts" },
  { key: "pores", name: "Pores" },
  { key: "lines", name: "Lines" },
  { key: "puffiness", name: "Under eye puffiness" },
  { key: "pigmentation", name: "Pigmentation" },
  { key: "sagging", name: "Sagging" },
];

export type SkinProfile = {
  scores: Scores;
  skinType: SkinType | null;
  age?: number | null;
  eyesAge?: number | null;
  metrics?: ReportMetric[];
};

/** Returns null when a score is missing: a guess could hide a reason to see a dermatologist. */
export function readProfile(parameters: Record<string, HautParam | undefined>): SkinProfile | null {
  const scores = {} as Scores;
  for (const key of Object.keys(ROUTINE_PARAMS) as (keyof Scores)[]) {
    const param = parameters[ROUTINE_PARAMS[key]];
    if (!param || param.error || typeof param.score !== "number") return null;
    scores[key] = Math.round(param.score);
  }
  const raw = String(parameters.skin_type?.classification ?? "").toLowerCase();
  const skinType = (["oily", "combination", "normal", "dry"] as const).find((type) => raw.includes(type)) ?? null;

  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : null);
  const age = num(parameters.age?.age ?? parameters.age?.value);
  const eyesAge = num(parameters.eyes_age?.eyes_age ?? parameters.eyes_age?.age ?? parameters.eyes_age?.value);

  const metrics: ReportMetric[] = REPORT_PARAMS.flatMap(({ key, name }) => {
    const p = parameters[key];
    if (!p || p.error || typeof p.score !== "number") return [];
    const maskRaw = p.masks?.front?.original;
    const mask = typeof maskRaw === "string" && maskRaw ? maskRaw : null;
    return [{ key, name, score: Math.max(0, Math.min(100, Math.round(p.score))), mask }];
  }).sort((a, b) => a.score - b.score);

  return { scores, skinType, age, eyesAge, metrics };
}

/**
 * Which Haut.AI `face_skin_analysis_3.parameters` feed each of our 5 shop concerns.
 * Haut.AI scores read like grades: higher = healthier skin ("Great" is the top tag).
 * So the concern with the LOWEST average score is the main concern.
 * Tune these lists if the mix of concerns coming out feels off.
 */
const CONCERN_PARAMS: Record<ConcernId, string[]> = {
  acne: ["breakouts", "pimples", "papules", "pustules", "inflammation"],
  pigmentation: ["pigmentation", "post_acne_hyperpigmentation", "sun_spots", "melasma"],
  ageing: ["lines", "fine_lines", "deep_lines", "sagging", "nasolabial_wrinkles", "forehead_lines", "marionette_lines", "crows_feet_lines"],
  dullness: ["uniformness", "hydration"],
  "dark-circles": ["dark_circles", "puffiness", "under_eye_lines", "lacrimal_grooves"],
};

type HautParam = {
  score?: unknown;
  error?: unknown;
  classification?: unknown;
  age?: unknown;
  eyes_age?: unknown;
  value?: unknown;
  masks?: { front?: { original?: unknown } };
};

export type ConcernResult = {
  concern: ConcernId;
  scores: Record<ConcernId, number | null>;
};

export function pickMainConcern(parameters: Record<string, HautParam | undefined>): ConcernResult | null {
  const scores = {} as Record<ConcernId, number | null>;

  for (const id of CONCERN_IDS) {
    const values = CONCERN_PARAMS[id]
      .map((key) => parameters[key])
      .filter((p): p is HautParam => !!p && !p.error && typeof p.score === "number")
      .map((p) => p.score as number);

    scores[id] = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  }

  const scored = CONCERN_IDS.filter((id) => scores[id] !== null);
  if (!scored.length) return null;

  const concern = scored.reduce((worst, id) => (scores[id]! < scores[worst]! ? id : worst));
  return { concern, scores };
}
