"use client";

import Link from "next/link";
import { getProduct, inr, productImage, type ProductId } from "@/lib/market/catalog";
import { useCart } from "./CartContext";

/** Same cleanser, moisturiser and sunscreen rules as lib/market/engine.ts. */
const COMBOS: { type: string; sign: string; why: string; ids: ProductId[]; bg: string }[] = [
  {
    type: "Oily or combination",
    sign: "Shiny all over, or just on your forehead and nose",
    why: "A soap-free wash and light gels that hydrate without adding grease.",
    ids: ["simple", "hydraveil", "deconstruct"],
    bg: "#eaf7f4",
  },
  {
    type: "Dry",
    sign: "Tight or flaky after washing",
    why: "A non-foaming cleanser and a rich cream to hold water in.",
    ids: ["cerave", "cetaphil", "spf60"],
    bg: "#e9eefb",
  },
  {
    type: "Normal",
    sign: "Not shiny, not tight",
    why: "A simple wash, a light gel and daily sunscreen to keep it that way.",
    ids: ["simple", "hydraveil", "spf60"],
    bg: "#f3f0f8",
  },
  {
    type: "Sensitive",
    sign: "Stings, itches or turns red easily",
    why: "The gentler cleanser, a light gel and no strong actives.",
    ids: ["cerave", "hydraveil", "spf60"],
    bg: "#fbeff3",
  },
];

const STEP_NAMES = ["Cleanse", "Moisturise", "Sunscreen"];

export default function StarterCombos() {
  const { addMany } = useCart();
  return (
    <section id="starter-combos" className="shopify-section section uy-sc">
      <div className="uy-ed__head">
        <span className="uy-ed__eyebrow">New to skincare?</span>
        <h2 className="uy-ed__heading">
          Start with <span>just three.</span>
        </h2>
        <p className="uy-ed__sub">
          Morning: cleanse, moisturise, sunscreen. Night: cleanse, moisturise. Pick your skin type.
        </p>
      </div>
      <div className="uy-sc__track">
        {COMBOS.map((c) => {
          const items = c.ids.map((id) => getProduct(id)!);
          const total = items.reduce((sum, p) => sum + p.maxPrice, 0);
          return (
            <article key={c.type} className="uy-sc__card" style={{ background: c.bg }}>
              <h3 className="uy-sc__t">{c.type}</h3>
              <p className="uy-sc__sign">{c.sign}</p>
              <ul className="uy-sc__items">
                {items.map((p, i) => (
                  <li key={p.id}>
                    <Link href={`/products/${p.id}`}>
                      <img src={productImage(p.id)} alt="" width={700} height={700} loading="lazy" />
                      <span>
                        <b>{STEP_NAMES[i]}</b>
                        {p.name}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="uy-sc__why">{c.why}</p>
              <button type="button" className="uy-ed__btn" onClick={() => addMany(c.ids.map((id) => ({ id })))}>
                Add all 3 &middot; up to {inr(total)}
              </button>
            </article>
          );
        })}
      </div>
      <p className="uy-sc__foot">
        Not sure of your skin type? <Link href="/pages/ai_demo">Scan your face for free</Link>
      </p>
    </section>
  );
}
