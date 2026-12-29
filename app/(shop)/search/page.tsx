"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import ProductCard from "@/components/shop/ProductCard";
import { PRODUCTS } from "@/lib/market/catalog";

function SearchInner() {
  const params = useSearchParams();
  const initial = params.get("q") ?? "";
  const [q, setQ] = useState(initial);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return PRODUCTS;
    return PRODUCTS.filter((p) =>
      [p.name, p.bestFor, p.step, ...p.concerns].join(" ").toLowerCase().includes(needle),
    );
  }, [q]);

  return (
    <section className="shopify-section section">
      <div className="page-width section-main-padding">
        <h1 className="main-page-title page-title h0">Search</h1>
        <div className="field" style={{ maxWidth: "56rem", marginBottom: "3.2rem" }}>
          <input
            id="SearchPageInput"
            className="field__input"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products or concerns"
          />
          <label className="field__label" htmlFor="SearchPageInput">
            Search products or concerns
          </label>
        </div>

        <p style={{ marginBottom: "2rem", fontSize: "1.4rem", color: "rgba(31,42,77,0.7)" }}>
          {results.length} product{results.length === 1 ? "" : "s"} found
        </p>

        <ul id="product-grid" className="grid product-grid grid--2-col-tablet-down grid--4-col-desktop">
          {results.map((product) => (
            <li key={product.id} className="grid__item">
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="page-width section-main-padding">Loading…</div>}>
      <SearchInner />
    </Suspense>
  );
}
