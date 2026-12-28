import type { Metadata } from "next";
import { DERMAT_WHATSAPP, getProduct } from "@/lib/market/catalog";
import { ProductCard } from "@/components/market/ui";

const WHEN = [
  "Breakouts score of 49 or below",
  "Pigmentation or uneven tone score below 40",
  "Matching brown patches on both cheeks, which may be melasma",
  "Dents or pits left by acne",
  "A mark that grows, bleeds, itches or changes colour",
  "Pregnant, breastfeeding, under 18 or on a skin prescription",
];

const BASICS = ["cerave", "hydraveil", "cetaphil", "spf60"].map((id) => getProduct(id)!);

export const metadata: Metadata = { title: "Talk to a dermatologist – Crafted for You" };

export default function DermatologistPage() {
  return (
    <>
      <section className="ms-sec page-width">
        <div className="ms-derm ms-derm--page">
          <div>
            <h1>Talk to a dermatologist</h1>
            <p>₹299 for a call. Any prescription products come from the dermatologist.</p>
            <a href={DERMAT_WHATSAPP} target="_blank" rel="noopener noreferrer" className="btn btn--primary">
              Book on WhatsApp
            </a>
          </div>
          <div>
            <h2>Call first if you have any of these</h2>
            <ul>
              {WHEN.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <section className="ms-sec page-width">
        <h2>Basics to use until the call</h2>
        <p className="ms-muted">
          Choose one moisturiser: Cetaphil for dry skin, Hydraveil for other skin types. No treatment serum, retinol or
          eye cream yet.
        </p>
        <ul className="ms-grid">
          {BASICS.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </ul>
      </section>
    </>
  );
}
