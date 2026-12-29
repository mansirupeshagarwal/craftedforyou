"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ReportMetric, SkinProfile } from "@/lib/concerns";
import type { Simulation } from "@/lib/haut";
import { amazonCart, DERMAT_WHATSAPP, getProduct, HOW_TO, productImage, STEPS, type ProductId } from "@/lib/market/catalog";
import { buildPlan, type Answers, type Pick } from "@/lib/market/engine";
import { priceRs } from "@/lib/shop/collections";
import { useCart } from "@/components/shop/CartContext";
import type { OwnKey, OwnRoutine } from "./ScanFlow";

/** Steps where the shopper's own product can stay. Serums can't: the rules pick those by concern. */
const OWN_STEP: Partial<Record<Pick["step"], { key: OwnKey; phrase: string }>> = {
  cleanse: { key: "wash", phrase: "your face wash" },
  moisturise: { key: "moist", phrase: "your moisturiser" },
  sunscreen: { key: "spf", phrase: "your sunscreen" },
  eyes: { key: "eye", phrase: "your under-eye product" },
};

const R_COPY: Record<string, [string, string]> = {
  uniformness: ["Some patches are darker than the rest.", "Evens out colour. Takes 8 to 12 weeks."],
  dark_circles: ["Dark shadow under the eyes.", "Eye care and daily SPF help eyes look rested."],
  redness: ["Skin looks red or flushed.", "Calms skin. Gentle on sensitive skin."],
  breakouts: ["Spots from clogged pores and oil.", "Clears pores. Use it consistently at night."],
  pores: ["Pores look bigger on nose and cheeks.", "Balances oil so pores look smaller."],
  lines: ["Fine lines around the eyes and forehead.", "Peptides under 25; starter retinol from age 25."],
  puffiness: ["Slight swelling under the eyes.", "Barrier eye cream in the morning helps soothe."],
  pigmentation: ["Small dark patches on the skin.", "Fades dark spots. Sunscreen stops new ones."],
  sagging: ["Cheeks and jawline are losing shape.", "Peptides and daily SPF support firmer-looking skin."],
};

function bandFor(score: number) {
  if (score >= 80) return { label: "Good", color: "#2F8A63", bar: "#3FAE7C" };
  if (score >= 60) return { label: "Average", color: "#B98A00", bar: "#F2C230" };
  return { label: "Could improve", color: "#D9661F", bar: "#F28C38" };
}

function ScoreRing({ value, color }: { value: number; color: string }) {
  const c = 2 * Math.PI * 18;
  return (
    <svg className="ufr-ring" width="54" height="54" viewBox="0 0 54 54" aria-hidden="true">
      <circle cx="27" cy="27" r="18" fill="none" stroke="#ECE8F3" strokeWidth="4" />
      <circle
        cx="27"
        cy="27"
        r="18"
        fill="none"
        stroke={color}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={`${(value / 100) * c} ${c}`}
        transform="rotate(-90 27 27)"
      />
      <text x="27" y="26" textAnchor="middle" fill="#26242e" fontSize="13" fontWeight="700">
        {value}
      </text>
      <text x="27" y="37" textAnchor="middle" fill="#26242e" fillOpacity="0.45" fontSize="8">
        100
      </text>
    </svg>
  );
}

const STEP_TINT: Record<string, string> = {
  cleanse: "mint",
  treat: "aqua",
  hydrate: "lav",
  moisturise: "sky",
  sunscreen: "sun",
  eyes: "pink",
};

export default function ScanReport({
  answers,
  own,
  profile,
  photoUrl,
  batchId,
  initialSim,
  skipped,
  demo,
  onRetake,
  onDeletePhoto,
}: {
  answers: Answers;
  own: OwnRoutine;
  profile: SkinProfile | null;
  photoUrl: string | null;
  batchId: string;
  initialSim: Simulation | null;
  skipped: boolean;
  demo: boolean;
  onRetake: () => void;
  onDeletePhoto: () => void;
}) {
  const { addMany } = useCart();
  const plan = buildPlan(answers);
  const keepsOwn = (step: Pick["step"], when: "AM" | "PM") => {
    const mine = OWN_STEP[step] && own[OWN_STEP[step].key];
    return !!mine && (mine.rating === "ok" || mine.rating === "good") && mine.times.includes(when);
  };
  // Their own product wins. If it works for them, we drop ours for that step entirely:
  // we never sell a different product just for the other time of day. If it is not working,
  // ours replaces it, but only at the times they actually use it.
  const picks: (Pick & { replacesOwn?: string })[] = plan.picks.flatMap((p) => {
    const stepOwn = OWN_STEP[p.step];
    const mine = stepOwn && own[stepOwn.key];
    if (!mine) return [p];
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
  const keptOwnPhrases = STEPS.flatMap((step) => {
    const stepOwn = OWN_STEP[step.id];
    const mine = stepOwn && own[stepOwn.key];
    return mine && stepOwn && (mine.rating === "ok" || mine.rating === "good") ? [stepOwn.phrase] : [];
  });
  const tips = own.serum
    ? [
        plan.route === "dermatologist"
          ? "Ask the dermatologist whether to keep using your current serum or treatment."
          : "Don't layer your current serum or treatment with a new one. Check with a dermatologist before using both.",
        ...plan.tips,
      ]
    : plan.tips;
  const [removed, setRemoved] = useState<Set<string>>(() => new Set());
  const [qty, setQty] = useState<Record<string, number>>({});
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetKey, setSheetKey] = useState<string | null>(null);
  const [faceIdx, setFaceIdx] = useState(0);
  const [sim, setSim] = useState<Simulation | null>(initialSim);
  const [simIdx, setSimIdx] = useState(0);
  const [simPos, setSimPos] = useState(50);
  const facesRef = useRef<HTMLDivElement>(null);

  // Poll SkinGPT simulation in the background if we have a real batchId and no sim yet.
  useEffect(() => {
    if (skipped || !batchId || sim) return;
    let active = true;
    let tries = 0;
    const poll = async () => {
      if (!active || tries >= 8) return;
      tries++;
      try {
        const res = await fetch(`/api/scan?batchId=${encodeURIComponent(batchId)}&sim=1`, { cache: "no-store" });
        const data = await res.json();
        if (active && data?.simulation) {
          setSim(data.simulation);
          return;
        }
      } catch {
        // Ignore transient poll errors
      }
      if (active && tries < 8) setTimeout(poll, 12000);
    };
    const timer = setTimeout(poll, 8000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [batchId, sim, skipped]);

  const metrics: ReportMetric[] =
    !skipped && profile?.metrics?.length
      ? profile.metrics
      : !skipped
        ? [
            { key: "breakouts", name: "Breakouts", score: answers.scores.breakouts, mask: null },
            { key: "pigmentation", name: "Pigmentation", score: answers.scores.pigmentation, mask: null },
            { key: "uniformness", name: "Uniformness", score: answers.scores.evenness, mask: null },
            { key: "lines", name: "Lines", score: answers.scores.lines, mask: null },
            { key: "pores", name: "Pores", score: answers.scores.pores, mask: null },
          ].sort((a, b) => a.score - b.score)
        : [];

  const focus = metrics.find((m) => m.score < 80) ?? null;
  const great = metrics.filter((m) => m.score >= 80).length;
  const lowUnder60 = metrics.filter((m) => m.score < 60);
  const showDerma = plan.route === "dermatologist" || lowUnder60.length > 0;

  const keptAll = picks.filter((p) => !removed.has(p.product));
  const total = keptAll.reduce((sum, p) => sum + getProduct(p.product)!.maxPrice * (qty[p.product] || 1), 0);
  const amzAll = amazonCart(
    keptAll.map((p) => getProduct(p.product)!),
    qty,
  );

  /** Everything to use at one time of day, in order: our picks plus products the shopper keeps. */
  const routineFor = (when: "AM" | "PM") =>
    STEPS.flatMap((step) => {
      const mine = OWN_STEP[step.id];
      const keepsMine = mine && keepsOwn(step.id, when) && !(step.id === "eyes" && plan.route === "dermatologist");
      return [
        ...(keepsMine
          ? [{ key: `own-${step.id}`, label: step.label, name: mine.phrase.replace("your", "Your own"), how: "Keep using it as you do now.", img: null }]
          : []),
        ...keptAll
          .filter((p) => p.step === step.id && (when === "AM" ? p.am : p.pm))
          .map((p) => ({
            key: p.product,
            label: step.label,
            name: getProduct(p.product)!.name,
            how: [HOW_TO[p.product], p.note && `${p.note}.`].filter(Boolean).join(" "),
            img: productImage(p.product),
          })),
      ];
    });

  const scrollFace = (next: number) => {
    const el = facesRef.current;
    if (!el || !metrics.length) return;
    const clamped = Math.max(0, Math.min(metrics.length - 1, next));
    setFaceIdx(clamped);
    const first = el.firstElementChild as HTMLElement | null;
    if (first) el.scrollTo({ left: clamped * (first.offsetWidth + 12), behavior: "smooth" });
  };

  const addRoutineToCart = (picks: Pick[]) => {
    addMany(picks.map((p) => ({ id: p.product as ProductId, qty: qty[p.product] || 1 })));
  };

  const simLevels = sim?.levels?.length ? sim.levels : sim ? [{ url: sim.url, label: "8 weeks", weeks: 8 }] : [];
  const activeSim = simLevels[simIdx] ?? simLevels[0] ?? null;

  return (
    <div className="ufr">
      {demo && (
        <p style={{ marginBottom: "1.6rem", padding: "1rem 1.4rem", borderRadius: "10px", background: "#f4f1f8", fontSize: "1.3rem" }}>
          Demo mode: placeholder scan scores are shown because Haut.AI keys are not configured locally.
        </p>
      )}

      <header className="ufr__top">
        <h2 className="ufr-h1">{skipped ? "Your skin plan" : "Your results"}</h2>
        <button type="button" className="ufr-pill" onClick={onRetake}>
          Retake
        </button>
      </header>

      <div className="ufr__layout" style={skipped ? { display: "block", maxWidth: 760, margin: "28px auto 0" } : undefined}>
        <dl className="ufr-cells" style={skipped ? { gridTemplateColumns: "1fr 1fr" } : undefined}>
          <div>
            <dt>Skin type</dt>
            <dd style={{ textTransform: "capitalize" }}>{answers.skinType}</dd>
          </div>
          {!skipped && (
            <>
              <div>
                <dt>Perceived age</dt>
                <dd>{profile?.age != null ? `${profile.age} years` : "–"}</dd>
              </div>
              <div>
                <dt>Eyes age</dt>
                <dd>{profile?.eyesAge != null ? `${profile.eyesAge} years` : "–"}</dd>
              </div>
            </>
          )}
          <div>
            <dt>Main find</dt>
            <dd>{focus?.name ?? plan.concern ?? "Basics only"}</dd>
          </div>
        </dl>

        {!skipped && metrics.length > 0 && (
          <div className="ufr__aside">
            <div className={`ufr-faces ${photoUrl ? "" : "is-compact"}`}>
              <button
                type="button"
                className="ufr-faces__nav is-prev"
                aria-label="Previous result"
                onClick={() => scrollFace(faceIdx - 1)}
              >
                &#8249;
              </button>
              <div className="ufr-faces__row" ref={facesRef} tabIndex={0} aria-label="Your scan results">
                {metrics.map((m, i) => {
                  const band = bandFor(m.score);
                  return (
                    <article key={m.key} className="ufr-face" aria-label={`${m.name}, ${band.label}, ${m.score} out of 100`}>
                      {photoUrl && (
                        <div className="ufr-face__img">
                          <img src={photoUrl} alt="" loading={i < 2 ? "eager" : "lazy"} />
                          {m.mask && <img className="ufr-face__mask" src={m.mask} alt="" loading="lazy" />}
                        </div>
                      )}
                      <div className="ufr-face__meta">
                        <div>
                          <b>{m.name}</b>
                          <span style={{ color: band.color }}>{band.label}</span>
                        </div>
                        <ScoreRing value={m.score} color={band.color} />
                      </div>
                    </article>
                  );
                })}
              </div>
              <button
                type="button"
                className="ufr-faces__nav is-next"
                aria-label="Next result"
                onClick={() => scrollFace(faceIdx + 1)}
              >
                &#8250;
              </button>
            </div>
            <div className="ufr-dots">
              {metrics.map((m, i) => (
                <button
                  key={m.key}
                  type="button"
                  className={i === faceIdx ? "is-on" : ""}
                  aria-label={m.name}
                  onClick={() => scrollFace(i)}
                />
              ))}
            </div>
          </div>
        )}

        <div className="ufr__main">
          {plan.route === "dermatologist" ? (
            <h3 className="ufr-concern">
              See a <span>dermatologist</span> first.
            </h3>
          ) : skipped ? (
            <h3 className="ufr-concern">
              {plan.concern ? (
                <>
                  Your main focus is <span>{plan.concern}</span>.
                </>
              ) : (
                "A simple routine that fits you."
              )}
            </h3>
          ) : (
            <h3 className="ufr-concern">
              {focus ? (
                <>
                  Your biggest concern is <span>{focus.name}</span>.
                </>
              ) : (
                "No big concerns. Sunscreen and basics are enough."
              )}
            </h3>
          )}

          {!skipped && metrics.length > 0 && (
            <button type="button" className="ufr-link" onClick={() => setSheetOpen(true)}>
              {great} of {metrics.length} areas look great &middot; See all &rarr;
            </button>
          )}

          {skipped && (
            <p className="ufr-meta" style={{ marginTop: "0.6rem" }}>
              Built from your answers (no face scan). Add a scan any time for measured scores.
            </p>
          )}

          {showDerma && (
            <section className="ufr-derma">
              <h3 className="ufr-derma__title">
                {plan.route === "dermatologist" ? "Dermatologist check recommended" : "Still concerned about your skin?"}
              </h3>
              {plan.route === "dermatologist" ? (
                <p>
                  ₹299 for a call. Stick to the gentle basics below until then. Reasons: {plan.reasons.join("; ")}.
                </p>
              ) : (
                <p>Talk it through with a dermatologist on WhatsApp.</p>
              )}
              <a className="ufr-derma__btn" href={DERMAT_WHATSAPP} target="_blank" rel="noopener noreferrer">
                <span>Book a dermat on WhatsApp</span>
              </a>
            </section>
          )}

          <section className="ufr-routine" aria-labelledby="ufr-routine-title">
            <p className="ufr-routine__kicker">
              {skipped ? "Matched to your answers" : "Picked by our skin AI & dermatologist rules"}
            </p>
            <h3 className="ufr-h2" id="ufr-routine-title">
              Your products
            </h3>
            <p className="ufr-routine__sub">
              {picks.length
                ? `${picks.length} ${picks.length === 1 ? "product" : "products"} matched to your skin. Remove anything you don't need.`
                : "Nothing new to buy."}
            </p>

            {picks.length === 0 && keptOwnPhrases.length > 0 && (
              <div className="uy-tips">
                <h4>Keep using what you have</h4>
                <p>
                  You told us {keptOwnPhrases.join(", ")} work{keptOwnPhrases.length === 1 ? "s" : ""} for you, so we are not
                  suggesting replacements. They are in your routine below.
                </p>
              </div>
            )}

            <div className="ufr-list">
              {picks.map((pick) => {
                const product = getProduct(pick.product)!;
                const step = STEPS.find((s) => s.id === pick.step)!;
                const isRemoved = removed.has(product.id);
                const q = qty[product.id] || 1;

                return (
                  <article key={product.id} className={`ufr-item ufr-card ${isRemoved ? "is-removed" : ""}`}>
                    <div className="ufr-card__top">
                      <Link
                        className={`ufr-item__media is-${STEP_TINT[pick.step] || "lav"}`}
                        href={`/products/${product.id}`}
                      >
                        <img src={productImage(product.id)} alt={product.name} loading="lazy" />
                      </Link>
                      <div className="ufr-card__head">
                        <p className="ufr-card__eyebrow">{step.label}</p>
                        <h4 className="ufr-item__title">
                          <Link href={`/products/${product.id}`}>{product.name}</Link>
                        </h4>
                        <div className="ufr-card__why">
                          <h5>Why we suggest it</h5>
                          <p>{pick.replacesOwn ? `${pick.replacesOwn} ` : ""}{pick.why}</p>
                        </div>
                      </div>
                    </div>

                    {isRemoved ? (
                      <button
                        type="button"
                        className="ufr-addback"
                        onClick={() =>
                          setRemoved((prev) => {
                            const next = new Set(prev);
                            next.delete(product.id);
                            return next;
                          })
                        }
                      >
                        + Add back
                      </button>
                    ) : (
                      <>
                        <div className="uy-stores">
                          <a href={product.amazon.url} target="_blank" rel="noopener noreferrer" className="uy-store uy-store--amazon">
                            <b>Buy on Amazon</b>
                            <span>{product.amazon.price ? priceRs(product.amazon.price) : "See price"}</span>
                          </a>
                          {product.blinkit ? (
                            <a href={product.blinkit.url} target="_blank" rel="noopener noreferrer" className="uy-store uy-store--blinkit">
                              <b>Buy on Blinkit</b>
                              <span>{product.blinkit.inStock ? priceRs(product.blinkit.price ?? product.maxPrice) : "Check stock"}</span>
                            </a>
                          ) : (
                            <span className="uy-store uy-store--none">Not on Blinkit</span>
                          )}
                        </div>
                        <div className="ufr-card__row">
                          <span className="ufr-card__when">Quantity</span>
                          <div className="ufr-qty" role="group" aria-label={`Quantity for ${product.name}`}>
                            <button
                              type="button"
                              onClick={() => {
                                if (q <= 1) setRemoved((prev) => new Set(prev).add(product.id));
                                else setQty((prev) => ({ ...prev, [product.id]: q - 1 }));
                              }}
                              aria-label={q <= 1 ? `Remove ${product.name}` : "Decrease quantity"}
                            >
                              {q <= 1 ? "×" : "−"}
                            </button>
                            <span>{q}</span>
                            <button
                              type="button"
                              onClick={() => setQty((prev) => ({ ...prev, [product.id]: Math.min(10, q + 1) }))}
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </article>
                );
              })}
            </div>

            {keptAll.length > 0 && (
              <div className="ufr-bar-buy">
                <div className="ufr-bar-buy__sum">
                  <span className="ufr-bar-buy__count">
                    {keptAll.length} {keptAll.length === 1 ? "product" : "products"}
                  </span>
                  <span className="ufr-bar-buy__total">
                    <b>Up to {priceRs(total)}</b>
                  </span>
                </div>
                {amzAll.items.length > 0 && (
                  <a href={amzAll.url} target="_blank" rel="noopener noreferrer" className="uy-store uy-store--amazon">
                    <b>
                      Add {amzAll.left.length ? `${amzAll.items.length} of ${keptAll.length}` : `all ${keptAll.length}`} to Amazon cart
                    </b>
                  </a>
                )}
              </div>
            )}
            {amzAll.items.length > 0 && amzAll.left.length > 0 && (
              <p className="ufr-routine__sub">
                Not included in the Amazon cart button: {amzAll.left.map((p) => p.name).join(", ")}. Use its own Buy button above.
              </p>
            )}
            {keptAll.length > 0 && (
              <button type="button" className="ufs-btn ufs-btn--outline" style={{ marginTop: "1.2rem" }} onClick={() => addRoutineToCart(keptAll)}>
                Save all {keptAll.length} to my bag
              </button>
            )}
          </section>

          <section className="ufr-routine" aria-labelledby="ufr-how-title">
            <h3 className="ufr-h2" id="ufr-how-title">
              Your routine
            </h3>
            <p className="ufr-routine__sub">Use them in this order, top to bottom.</p>
            <div className="uy-day">
              {(["AM", "PM"] as const).map((when) => (
                <div key={when} className={`uy-day__col is-${when.toLowerCase()}`}>
                  <h4>{when === "AM" ? "Morning" : "Night"}</h4>
                  <ol>
                    {routineFor(when).map((item, i) => (
                      <li key={item.key}>
                        <p className="uy-day__step">
                          {i + 1}. {item.label}
                        </p>
                        {item.img && <img src={item.img} alt="" loading="lazy" />}
                        <p className="uy-day__name">{item.name}</p>
                        <p className="uy-day__how">{item.how}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>

            <div className="uy-tips">
              <h4>Good to know</h4>
              <ul>
                {tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
                <li>Scan again after 28 days to track progress.</li>
              </ul>
            </div>
          </section>

          {activeSim && (
            <section className="ufr-sim" aria-label="SkinGPT preview">
              <h3 className="ufr-h2 ufr-sim__title">See possible results</h3>
              <p className="ufr-sim__sub">Your skin, simulated by SkinGPT. Not a promise of results.</p>
              {simLevels.length > 1 && (
                <div className="ufr-sim__tabs" role="tablist">
                  {simLevels.map((l, i) => (
                    <button
                      key={l.weeks}
                      type="button"
                      role="tab"
                      aria-selected={i === simIdx}
                      className={i === simIdx ? "is-on" : ""}
                      onClick={() => setSimIdx(i)}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="ufr-sim__frame" style={{ "--pos": `${simPos}%` } as React.CSSProperties}>
                <img src={activeSim.url} alt={`Simulated skin after ${activeSim.label}`} />
                {photoUrl && <img className="ufr-sim__before" src={photoUrl} alt="Your skin now" />}
                <span className="ufr-sim__line" aria-hidden="true" />
                <span className="ufr-sim__tag is-now">Now</span>
                <span className="ufr-sim__tag is-then">Week {activeSim.weeks}</span>
                <input
                  className="ufr-sim__range"
                  type="range"
                  min={0}
                  max={100}
                  value={simPos}
                  onChange={(e) => setSimPos(Number(e.target.value))}
                  aria-label={`Compare now with ${activeSim.label}`}
                />
              </div>
              <p className="ufr-sim__note">Drag the line. Real results vary from person to person.</p>
            </section>
          )}

          <footer className="ufr-foot">
            <div className="ufr-foot__actions">
              <button type="button" onClick={onRetake}>
                Retake scan
              </button>
              {photoUrl && (
                <button type="button" onClick={onDeletePhoto}>
                  Delete my photo
                </button>
              )}
            </div>
            <p>Scores from Haut.AI. This is not medical advice. See a dermatologist for skin concerns.</p>
          </footer>
        </div>
      </div>

      {sheetOpen && (
        <div className="ufr-sheet" role="dialog" aria-modal="true" aria-labelledby="ufr-sheet-title">
          <div className="ufr-sheet__backdrop" onClick={() => setSheetOpen(false)} />
          <div className="ufr-sheet__panel">
            <button type="button" className="ufr-pill" onClick={() => setSheetOpen(false)}>
              &larr; Back
            </button>
            <h3 className="ufr-h2" id="ufr-sheet-title">
              All results
            </h3>
            <p className="ufr-meta" style={{ textTransform: "capitalize" }}>
              {answers.skinType} skin
            </p>
            {metrics.map((m) => {
              const band = bandFor(m.score);
              const open = sheetKey === m.key;
              const [saw, helps] = R_COPY[m.key] ?? ["", ""];
              return (
                <div key={m.key} className={`ufr-result ${open ? "is-open" : ""}`}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setSheetKey(open ? null : m.key)}
                  >
                    <span className="ufr-result__row">
                      <b>{m.name}</b>
                      <b style={{ color: band.color }}>
                        {band.label} &middot; {m.score}
                      </b>
                    </span>
                    <span className="ufr-bar">
                      <i style={{ width: `${m.score}%`, background: band.bar }} />
                    </span>
                  </button>
                  {open && (
                    <div className="ufr-result__more">
                      {photoUrl && (
                        <div className="ufr-face__img">
                          <img src={photoUrl} alt="" />
                          {m.mask && <img className="ufr-face__mask" src={m.mask} alt="" />}
                        </div>
                      )}
                      <p className="ufr-kicker">What we saw</p>
                      <p className="ufr-copy">{m.score < 80 ? saw : "Looking good. Keep it up."}</p>
                      <p className="ufr-kicker">What helps</p>
                      <p className="ufr-copy">{helps}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
