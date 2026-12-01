// Star rewards for Snacky Dash. Boosters (Shuffle, Undo) are only ever earned with stars:
//  - a level's first 3-star clear pays one Shuffle and one Undo
//  - every 9 stars in total pays one more booster, cycling Magnet, Shuffle, Undo, Magnet, Shuffle, Undo...
// All of it is pure, so it can be tested without the game.

export const STARS_PER_REWARD = 9;

export type Booster = "shuffle" | "undo" | "magnet";

const CYCLE: Booster[] = ["magnet", "shuffle", "undo"];

/** The booster paid by the k-th star reward (k starts at 1). */
export const boosterAt = (k: number): Booster => CYCLE[(k - 1) % CYCLE.length];

export const totalStars = (stars: Record<number, number>) => Object.values(stars).reduce((a, b) => a + b, 0);

/** Stars collected toward the next reward, 0 to 9. A full 9 means a reward is waiting to be claimed. */
export const starsTowardReward = (total: number, claimed: number) => Math.max(0, Math.min(STARS_PER_REWARD, total - STARS_PER_REWARD * claimed));

export interface Earned {
  /** This clear was the level's first 3-star clear. */
  clear: boolean;
  /** One entry per star reward unlocked by this clear. */
  milestones: Booster[];
  shuffles: number;
  undos: number;
  magnets: number;
  /** Meter before and after this clear, 0 to 9, for the animation. */
  before: number;
  after: number;
  /** Star rewards claimed once this clear is counted. */
  claimed: number;
}

/** Works out the boosters a finished level pays. `got` is the stars earned this run (1 to 3). */
export function earnRewards(stars: Record<number, number>, claimed: number, level: number, got: number): { stars: Record<number, number>; earned: Earned } {
  const prev = stars[level] ?? 0;
  const nextStars = { ...stars, [level]: Math.max(prev, got) };
  const before = starsTowardReward(totalStars(stars), claimed);
  const total = totalStars(nextStars);
  const due = Math.max(0, Math.floor(total / STARS_PER_REWARD) - claimed);
  const clear = got === 3 && prev < 3;
  const milestones: Booster[] = [];
  for (let i = 1; i <= due; i++) milestones.push(boosterAt(claimed + i));
  const shuffles = (clear ? 1 : 0) + milestones.filter((m) => m === "shuffle").length;
  const undos = (clear ? 1 : 0) + milestones.filter((m) => m === "undo").length;
  const magnets = milestones.filter((m) => m === "magnet").length;
  return {
    stars: nextStars,
    earned: { clear, milestones, shuffles, undos, magnets, before, after: starsTowardReward(total, claimed), claimed: claimed + due },
  };
}
