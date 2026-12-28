"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CONCERNS, PRODUCTS, STEPS } from "@/lib/market/catalog";
import { ProductCard } from "@/components/market/ui";

export default function Shop() {
  const params = useSearchParams();
  const concern = CONCERNS.find((c) => c.id === params.get("concern"));
  const step = concern ? undefined : STEPS.find((s) => s.id === params.get("step"));

  const products = PRODUCTS.filter((p) => {
    if (concern) return p.concerns.includes(concern.id);
    if (step) return p.step === step.id;
    return true;
  });

  const chip = (label: string, query: string, active: boolean) => (
    <Link
      key={label}
      href={`/shop${query}`}
      scroll={false}
      className={`ms-chip${active ? " is-on" : ""}`}
      aria-current={active ? "true" : undefined}
    >
      {label}
    </Link>
  );

  return (
    <>
      <nav className="ms-filters" aria-label="Filter by step">
        {chip("All", "", !concern && !step)}
        {STEPS.map((s) => chip(s.label, `?step=${s.id}`, step?.id === s.id))}
      </nav>
      <nav className="ms-filters" aria-label="Filter by concern">
        {CONCERNS.map((c) => chip(c.label, `?concern=${c.id}`, concern?.id === c.id))}
      </nav>

      <p className="ms-muted" role="status">
        {products.length} {products.length === 1 ? "product" : "products"}
      </p>
      <ul className="ms-grid">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </ul>
    </>
  );
}
