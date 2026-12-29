import "server-only";

/**
 * Haut.AI Face Skin Analysis 3.0 "quality" parameter, per side.
 * score 51-100 = good. score 1-50 = retake. Any false flag means at least one problem.
 * Source: docs.saas.haut.ai "Quality" (face-skin-analysis-3-0/quality).
 */
type QualityFlags = {
  score?: unknown;
  has_face?: unknown;
  has_enough_skin?: unknown;
  has_valid_pose?: unknown;
  has_good_resolution?: unknown;
  has_no_blur?: unknown;
  has_no_occlusions?: unknown;
  has_no_eyeglasses?: unknown;
  has_no_hair_bangs?: unknown;
  has_good_exposure?: unknown;
  has_uniform_illumination?: unknown;
  has_no_shadows?: unknown;
};

/** Plain-language retake hint for each flag, in priority order (most blocking first). */
const HINTS: [keyof QualityFlags, string][] = [
  ["has_face", "We couldn't find a face. Centre your face in the frame and try again."],
  ["has_enough_skin", "Too little of your face is visible. Move closer and remove anything covering it."],
  ["has_no_occlusions", "Something is covering part of your face. Remove it and try again."],
  ["has_valid_pose", "Look straight at the camera with your head level."],
  ["has_good_resolution", "The photo is too low resolution. Use a sharper, closer shot."],
  ["has_no_blur", "The photo looks blurry. Hold still and let the camera focus."],
  ["has_good_exposure", "The photo is too dark or too bright. Face a window or soft light."],
  ["has_uniform_illumination", "Light is falling unevenly. Face a window or a soft, even light."],
  ["has_no_shadows", "Shadows are falling across your face. Move to even light."],
  ["has_no_eyeglasses", "Take off your glasses for the scan."],
  ["has_no_hair_bangs", "Pull your hair back so your forehead is clear."],
];

export type QualityVerdict = { ok: true } | { ok: false; message: string };

// LIQA already guides the capture, so don't reject laptop photos for soft
// quality issues (low resolution, blur, lighting, glasses, hair). Only block
// when the face itself can't be read: missing face/skin, occlusion, bad pose.
const NON_BLOCKING_FLAGS = new Set<keyof QualityFlags>([
  "has_good_resolution",
  "has_no_blur",
  "has_good_exposure",
  "has_uniform_illumination",
  "has_no_shadows",
  "has_no_eyeglasses",
  "has_no_hair_bangs",
]);

export function checkQuality(quality: unknown): QualityVerdict {
  const front = (quality as { front?: QualityFlags } | null | undefined)?.front;
  if (!front) {
    return { ok: false, message: "We couldn't find a face. Centre your face in the frame and try again." };
  }

  const score = typeof front.score === "number" ? front.score : null;
  if (score !== null && score > 50) return { ok: true };

  const failing = HINTS.find(([flag]) => !NON_BLOCKING_FLAGS.has(flag) && front[flag] === false);
  if (failing) return { ok: false, message: failing[1] };

  const softOnly = HINTS.some(([flag]) => NON_BLOCKING_FLAGS.has(flag) && front[flag] === false);
  if (softOnly) return { ok: true };

  return { ok: false, message: "This photo isn't clear enough for a reliable result. Please retake it in good light." };
}
