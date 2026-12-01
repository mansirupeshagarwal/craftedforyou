import { STARS_PER_REWARD, type Booster } from "@/lib/snacky/rewards";

const NAME: Record<Booster, string> = { shuffle: "🔀 Shuffle", undo: "↩︎ Undo", magnet: "🧲 Magnet" };

interface Props {
  /** Stars collected toward the next reward, 0 to 9. */
  filled: number;
  /** How many of the filled stars were just earned, so they pop in. */
  fresh?: number;
  /** The booster the next reward pays. */
  next: Booster;
  /** Shown in the menu, where a full meter means a reward is waiting for the next clear. */
  waiting?: boolean;
  compact?: boolean;
}

/** Nine stars that lead to a gift box. Every 9 stars pays a free Shuffle or Undo. */
export default function StarMeter({ filled, fresh = 0, next, waiting = false, compact = false }: Props) {
  const full = filled >= STARS_PER_REWARD;
  const left = STARS_PER_REWARD - filled;
  const label = full
    ? waiting
      ? `Reward waiting: clear a level to get a free ${NAME[next]}`
      : "Reward unlocked!"
    : `${left} more ★ for a free ${NAME[next]}`;
  return (
    <div className={`sd-meter${full ? " sd-meter--full" : ""}${compact ? " sd-meter--compact" : ""}`} role="img" aria-label={`${filled} of ${STARS_PER_REWARD} stars. ${label}`}>
      <div className="sd-meter__row" aria-hidden="true">
        {Array.from({ length: STARS_PER_REWARD }, (_, i) => {
          const on = i < filled;
          const isNew = on && i >= filled - fresh;
          return (
            <span
              key={i}
              className={`sd-meter__star${on ? " on" : ""}${isNew ? " new" : ""}`}
              style={isNew ? { animationDelay: `${(i - (filled - fresh)) * 0.15 + 0.3}s` } : undefined}
            >
              ★
            </span>
          );
        })}
        <span className="sd-meter__line" />
        <span className="sd-meter__gift">🎁</span>
      </div>
      <div className="sd-meter__label">{label}</div>
    </div>
  );
}
