export type ConcernId = "acne" | "pigmentation" | "ageing" | "dullness" | "dark-circles";

export const CONCERN_IDS: ConcernId[] = ["acne", "pigmentation", "ageing", "dullness", "dark-circles"];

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

type HautParam = { score?: unknown; error?: unknown };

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
