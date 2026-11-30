import Image from "next/image";
import type { ConcernId } from "@/lib/concerns";
import type { Simulation } from "@/lib/haut";
import { collectionUrl, productUrl, recommendations } from "@/lib/recommendations";
import { ArrowUpRight } from "../Icons";

export default function Result({
  concern,
  demo,
  simulation,
  onRetake,
}: {
  concern: ConcernId;
  demo: boolean;
  simulation: Simulation | null;
  onRetake: () => void;
}) {
  const rec = recommendations[concern];

  return (
    <div className="az__result">
      <div className="az__card az__verdict">
        <span className="az__pill">Your main concern</span>
        <h1 className="az__title">
          <em>{rec.label}</em>
        </h1>
        <p className="az__lead">{rec.summary}</p>
        {demo && <p className="az__demo">Demo mode: no Haut.AI keys are set, so this result is a placeholder.</p>}
      </div>

      {simulation && (
        <figure className="az__sim">
          {/* Signed SkinGPT URL from Haut.AI, so a plain img avoids a remote image domain config. */}
          <img src={simulation.url} alt={`Simulated skin: ${simulation.label}`} />
          <figcaption>{simulation.label}. Simulated by SkinGPT, not a medical result.</figcaption>
        </figure>
      )}

      <h2 className="az__sub">Your routine for {rec.label.toLowerCase()}</h2>
      <ul className="az__products">
        {rec.products.map((p) => (
          <li key={p.handle}>
            <a href={productUrl(p.handle)} className="az__product" target="_blank" rel="noopener noreferrer">
              <div className="az__thumb">
                <Image src={`/products/${p.handle}.png`} alt="" width={300} height={300} sizes="(max-width: 749px) 45vw, 22vw" />
              </div>
              <h3>{p.title}</h3>
              <p>Rs. {p.price.toFixed(2)}</p>
            </a>
          </li>
        ))}
      </ul>

      <div className="az__actions az__actions--center">
        <a href={collectionUrl(rec.collection)} className="btn btn--primary" target="_blank" rel="noopener noreferrer">
          Shop all {rec.label.toLowerCase()} <ArrowUpRight />
        </a>
        <button className="az__link" onClick={onRetake}>
          Retake scan
        </button>
      </div>
      <p className="az__fine az__fine--center">Check in at 6 weeks. No improvement? Full refund.</p>
    </div>
  );
}
