"use client";

import Link from "next/link";
import { productImage, type Product, type ProductId } from "@/lib/market/catalog";
import { priceRs } from "@/lib/shop/collections";
import { useCart } from "./CartContext";

export default function ProductCard({ product }: { product: Product & { id: ProductId } }) {
  const { addItem } = useCart();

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

          <div className="quick-add no-js-hidden">
            <button
              type="button"
              className="quick-add__submit button button--full-width button--secondary"
              onClick={() => addItem(product.id, 1)}
            >
              <span>Add to cart</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
