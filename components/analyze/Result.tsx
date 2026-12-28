import Image from "next/image";
import Link from "next/link";
import type { Simulation } from "@/lib/haut";
import { amazonCart, DERMAT_WHATSAPP, getProduct, inr, productImage, STEPS } from "@/lib/market/catalog";
import { buildPlan, type Answers, type Pick, type Scores } from "@/lib/market/engine";
import { BuyLinks, SourceTag, StoreNote } from "@/components/market/ui";
import "@/components/market/market.css";

const SCORE_LABELS: [keyof Scores, string][] = [
  ["breakouts", "Breakouts"],
  ["pigmentation", "Pigmentation"],
  ["evenness", "Even tone"],
  ["lines", "Fine lines"],
  ["pores", "Pores"],
  ["hydration", "Hydration"],
];

export default function Result({
  answers,
  demo,
  simulation,
  onEdit,
  onRetake,
}: {
  answers: Answers;
  demo: boolean;
  simulation: Simulation | null;
  onEdit: () => void;
  onRetake: () => void;
}) {
  const plan = buildPlan(answers);
  const products = plan.picks.map((pick) => getProduct(pick.product)!);
  const total = products.reduce((sum, p) => sum + p.maxPrice, 0);
  const cart = amazonCart(products);

  return (
    <div className="ms ms-flow">
      {demo && <p className="az__demo">Demo mode: no Haut.AI keys are set, so these scores are placeholders.</p>}

      {plan.route === "dermatologist" ? (
        <div className="ms-derm ms-derm--page">
          <div>
            <h1>See a dermatologist first</h1>
            <p>₹299 for a call. Use only the basics below until then.</p>
            <a href={DERMAT_WHATSAPP} target="_blank" rel="noopener noreferrer" className="btn btn--primary">
              Book on WhatsApp
            </a>
          </div>
          <div>
            <h2>Why</h2>
            <ul>
              {plan.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <>
          <h1>
            {plan.concern ? (
              <>
                Your main focus: <span className="ms-accent">{plan.concern.toLowerCase()}</span>
              </>
            ) : (
              "Your skin only needs the basics"
            )}
          </h1>
          <p className="ms-muted">
            {products.length} products, up to {inr(total)} in total.
          </p>
        </>
      )}

      <ul className="ms-scores" aria-label="Your scan scores out of 100, higher is healthier">
        {SCORE_LABELS.map(([key, label]) => (
          <li key={key}>
            <b>{answers.scores[key]}</b>
            {label}
          </li>
        ))}
      </ul>
      <p className="ms-muted">Scores are out of 100. Higher is healthier.</p>

      <section className="ms-cart">
        <div>
          <h2>{cart.left.length ? `Add ${cart.items.length} of ${products.length} to Amazon` : "Get it all on Amazon"}</h2>
          <p>
            About {inr(cart.total)}. Sign in to Amazon, then confirm the items.
            {cart.left.length > 0 && ` Buy ${cart.left.map((p) => p.name).join(" and ")} separately below.`}
          </p>
          <p>Blinkit has no one-tap cart. Use the Blinkit buttons below.</p>
        </div>
        <a href={cart.url} target="_blank" rel="noopener noreferrer">
          Add {cart.items.length} to Amazon cart
        </a>
      </section>

      <ol className="ms-plan">
        {plan.picks.map((pick) => (
          <PlanRow key={pick.product} pick={pick} />
        ))}
      </ol>

      <div className="ms-ampm">
        {(["am", "pm"] as const).map((time) => (
          <section key={time}>
            <h2>{time === "am" ? "Morning" : "Night"}</h2>
            <ol>
              {plan.picks
                .filter((p) => p[time])
                .map((p) => (
                  <li key={p.product}>
                    {getProduct(p.product)!.name}
                    {p.note && <small>{p.note}</small>}
                  </li>
                ))}
            </ol>
          </section>
        ))}
      </div>

      <section className="ms-tips">
        <h2>How to use it</h2>
        <ul>
          {plan.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
          <li>Scan again after 28 days.</li>
          <li>If your skin reacts, stop the new product. See a dermatologist if it does not settle.</li>
        </ul>
      </section>

      {simulation && plan.route === "buy" && (
        <figure className="az__sim">
          {/* Signed SkinGPT URL from Haut.AI, so a plain img avoids a remote image domain config. */}
          <img src={simulation.url} alt={`Simulated skin: ${simulation.label}`} />
          <figcaption>{simulation.label}. Simulated by SkinGPT, not a promise of results.</figcaption>
        </figure>
      )}

      <div className="ms-row">
        <button type="button" className="ms-textlink" onClick={onEdit}>
          Change my answers
        </button>
        <button type="button" className="ms-textlink" onClick={onRetake}>
          Retake scan
        </button>
      </div>
      <StoreNote />
    </div>
  );
}

function PlanRow({ pick }: { pick: Pick }) {
  const product = getProduct(pick.product)!;
  const step = STEPS.find((s) => s.id === pick.step)!;
  const when = pick.am && pick.pm ? "Morning and night" : pick.am ? "Morning" : "Night";

  return (
    <li>
      <Link href={`/products/${product.id}`} className="ms-plan__shot">
        <Image src={productImage(product.id)} alt={product.name} width={130} height={130} />
      </Link>
      <div>
        <p className="ms-plan__step">
          {step.label} · {pick.note ?? when}
        </p>
        <h2>
          <Link href={`/products/${product.id}`}>{product.name}</Link>
        </h2>
        <p>{pick.why}</p>
        <p className="ms-card__price">
          Up to {inr(product.maxPrice)} <span>· {product.size}</span>
        </p>
        <SourceTag product={product} />
      </div>
      <BuyLinks product={product} />
    </li>
  );
}
