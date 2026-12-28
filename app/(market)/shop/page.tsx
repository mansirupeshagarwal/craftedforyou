import type { Metadata } from "next";
import { Suspense } from "react";
import Shop from "./Shop";

export const metadata: Metadata = { title: "Shop skincare – Crafted for You" };

export default function ShopPage() {
  return (
    <section className="ms-sec page-width">
      <h1>Shop</h1>
      <Suspense fallback={<p className="ms-muted">Loading products…</p>}>
        <Shop />
      </Suspense>
    </section>
  );
}
