"use client";

import { useMemo, useState } from "react";
import type { Product, ProductId } from "@/lib/market/catalog";
import ProductCard from "./ProductCard";

type SortKey = "featured" | "title-asc" | "title-desc" | "price-asc" | "price-desc";

export default function AllProductsGrid({ products }: { products: readonly (Product & { id: ProductId })[] }) {
  const [sort, setSort] = useState<SortKey>("featured");
  const [maxPrice, setMaxPrice] = useState("");
  const [onlyBlinkit, setOnlyBlinkit] = useState(false);

  const filtered = useMemo(() => {
    const cap = Number(maxPrice);
    const list = products.filter((p) => {
      if (onlyBlinkit && (!p.blinkit || !p.blinkit.inStock)) return false;
      if (maxPrice && Number.isFinite(cap) && cap > 0 && p.maxPrice > cap) return false;
      return true;
    });
    if (sort === "title-asc") return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "title-desc") return [...list].sort((a, b) => b.name.localeCompare(a.name));
    if (sort === "price-asc") return [...list].sort((a, b) => a.maxPrice - b.maxPrice);
    if (sort === "price-desc") return [...list].sort((a, b) => b.maxPrice - a.maxPrice);
    return list;
  }, [products, sort, maxPrice, onlyBlinkit]);

  return (
    <div className="section-product-grid-padding gradient color-scheme-1">
      <aside className="facets-wrapper page-width" id="main-collection-filters">
        <div className="facets-container">
          <div className="facets">
            <div className="facets__form" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "1.6rem", justifyContent: "space-between", width: "100%" }}>
              <div className="facets__wrapper" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "1.6rem" }}>
                <h2 className="facets__heading caption-large text-body" style={{ margin: 0 }}>
                  Filter:
                </h2>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "0.6rem", fontSize: "1.4rem", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={onlyBlinkit}
                    onChange={(e) => setOnlyBlinkit(e.target.checked)}
                  />
                  <span>In stock on Blinkit</span>
                </label>
                <label style={{ display: "inline-flex", alignItems: "center", gap: "0.6rem", fontSize: "1.4rem" }}>
                  <span>Max price ₹</span>
                  <input
                    type="number"
                    min={0}
                    max={2000}
                    placeholder="975"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    style={{ width: "8rem", padding: "0.4rem 0.8rem", border: "1px solid rgba(31,42,77,.2)", borderRadius: "8px", font: "inherit" }}
                  />
                </label>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "1.6rem" }}>
                <div className="facet-filters sorting caption" style={{ padding: 0 }}>
                  <div className="facet-filters__field">
                    <h2 className="facet-filters__label caption-large text-body" style={{ margin: 0 }}>
                      <label htmlFor="SortBy">Sort by:</label>
                    </h2>
                    <div className="select">
                      <select
                        id="SortBy"
                        className="facet-filters__sort select__select caption-large"
                        value={sort}
                        onChange={(e) => setSort(e.target.value as SortKey)}
                      >
                        <option value="featured">Most relevant</option>
                        <option value="title-asc">Alphabetically, A-Z</option>
                        <option value="title-desc">Alphabetically, Z-A</option>
                        <option value="price-asc">Price, low to high</option>
                        <option value="price-desc">Price, high to low</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div className="product-count light" role="status">
                  <h2 className="product-count__text text-body" style={{ margin: 0 }}>
                    <span>{filtered.length} products</span>
                  </h2>
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <div className="product-grid-container" id="ProductGridContainer">
        <div className="collection page-width">
          <ul id="product-grid" className="grid product-grid grid--2-col-tablet-down grid--4-col-desktop">
            {filtered.map((product) => (
              <li key={product.id} className="grid__item">
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
