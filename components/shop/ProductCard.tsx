"use client";

import Link from "next/link";
import { productImage, type Product, type ProductId } from "@/lib/market/catalog";
import { CARD_WHY, priceRs } from "@/lib/shop/collections";

export default function ProductCard({ product }: { product: Product & { id: ProductId } }) {
  return (
    <div className="card-wrapper product-card-wrapper underline-links-hover">
      <div className="card card--standard card--media" style={{ "--ratio-percent": "100%" } as React.CSSProperties}>
        <div className="card__inner color-scheme-2 gradient ratio" style={{ "--ratio-percent": "100%" } as React.CSSProperties}>
          <div className="card__media">
            <div className="media media--transparent media--hover-effect">
              <img
                src={productImage(product.id)}
                alt={product.name}
                className="motion-reduce"
                loading="lazy"
                width={700}
                height={700}
              />
            </div>
          </div>
          <div className="card__content">
            <div className="card__information">
              <h3 className="card__heading">
                <Link href={`/products/${product.id}`} className="full-unstyled-link">
                  {product.name}
                </Link>
              </h3>
            </div>
          </div>
        </div>

        <div className="card__content">
          <div className="card__information">
            <h3 className="card__heading h5">
              <Link href={`/products/${product.id}`} className="full-unstyled-link">
                {product.name}
              </Link>
            </h3>
            <div className="card-information">
              <span className="caption-large light">{product.size}</span>
              <div className="price">
                <div className="price__container">
                  <div className="price__regular">
                    <span className="price-item price-item--regular">Up to {priceRs(product.maxPrice)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: "1rem",
              padding: "1rem 1.2rem",
              borderRadius: "1.2rem",
              background: "#f4f1f8",
              fontSize: "1.25rem",
              lineHeight: 1.45,
              color: "#2b2940",
            }}
          >
            <strong style={{ display: "block", fontSize: "1.1rem", letterSpacing: "0.06em", textTransform: "uppercase", color: "#4e54a6", marginBottom: "0.3rem" }}>
              Who needs it
            </strong>
            <span>{CARD_WHY[product.id]}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
