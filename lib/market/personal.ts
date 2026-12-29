import type { Pick } from "./engine";
import type { OwnKey, OwnRoutine } from "@/components/scan/ScanFlow";

/** Steps where the shopper's own product can stay. Serums can't: the rules pick those by concern. */
export const OWN_STEP: Partial<Record<Pick["step"], { key: OwnKey; phrase: string }>> = {
  cleanse: { key: "wash", phrase: "your face wash" },
  moisturise: { key: "moist", phrase: "your moisturiser" },
  sunscreen: { key: "spf", phrase: "your sunscreen" },
  eyes: { key: "eye", phrase: "your under-eye product" },
};

export type PersonalPick = Pick & { replacesOwn?: string };

export function ownForStep(step: Pick["step"], own: OwnRoutine) {
  const stepOwn = OWN_STEP[step];
  return stepOwn ? own[stepOwn.key] : undefined;
}

/** True when the shopper's own product for this step works for them at this time of day. */
export function keepsOwnAt(step: Pick["step"], when: "AM" | "PM", own: OwnRoutine) {
  const mine = ownForStep(step, own);
  return !!mine && (mine.rating === "ok" || mine.rating === "good") && mine.times.includes(when);
}

/** "your moisturiser" etc. when the shopper keeps their own product for this step. */
export function keptOwnPhrase(step: Pick["step"], own: OwnRoutine): string | null {
  const stepOwn = OWN_STEP[step];
  const mine = stepOwn ? own[stepOwn.key] : undefined;
  return mine && stepOwn && (mine.rating === "ok" || mine.rating === "good") ? stepOwn.phrase : null;
}

/**
 * Adapt the plan to what the shopper already uses.
 * Works for them -> our pick for that step is dropped entirely (never sold for the other time).
 * Not working -> ours replaces it, only at the times they actually use it.
 */
export function personalisePicks(picks: Pick[], own: OwnRoutine): PersonalPick[] {
  return picks.flatMap((p) => {
    const stepOwn = OWN_STEP[p.step];
    const mine = stepOwn ? own[stepOwn.key] : undefined;
    if (!mine || !stepOwn) return [p];
    if (mine.rating === "ok" || mine.rating === "good") return [];
    if (mine.rating === "bad") {
      const am = p.am && mine.times.includes("AM");
      const pm = p.pm && mine.times.includes("PM");
      const when =
        mine.times.length === 2 ? "morning and night" : mine.times[0] === "AM" ? "the morning" : "the night";
      return [
        {
          ...(am || pm ? { ...p, am, pm } : p),
          replacesOwn: `You already use ${stepOwn.phrase} in ${when} and said it is not working for you, so we suggest this instead.`,
        },
      ];
    }
    return [p];
  });
}
