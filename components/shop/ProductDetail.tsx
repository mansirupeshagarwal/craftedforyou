"use client";

import Link from "next/link";
import { useState } from "react";
import { productImage, type Product, type ProductId } from "@/lib/market/catalog";
import { priceRs, type ProductCopy } from "@/lib/shop/collections";
import { useCart } from "./CartContext";

export default function ProductDetail({
  product,
  copy,
}: {
  product: Product & { id: ProductId };
  copy: ProductCopy;
}) {
  const { addItem } = useCart();
  const [qty, setQty] = useState(1);

  return (
    <section className="shopify-section section">
      <div className="section-main-padding gradient color-scheme-1">
        <div className="page-width">
          <div className="product product--medium product--left product--thumbnail product--mobile-show grid grid--1-col grid--2-col-tablet">
            <div className="grid__item product__media-wrapper">
              <div className="product__column-sticky">
                <div className="product-media-container media-type-image media-fit-contain global-media-settings gradient constrain-height" style={{ "--ratio": 1, "--preview-ratio": 1, borderRadius: "1.6rem", overflow: "hidden", background: "#f4f1f8" } as React.CSSProperties}>
                  <div className="product__media media media--transparent">
                    <img
                      src={productImage(product.id)}
                      alt={product.name}
                      width={700}
                      height={700}
                      style={{ objectFit: "contain", width: "100%", height: "100%" }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="product__info-wrapper grid__item">
              <div className="product__info-container product__column-sticky">
                <p className="uy-eyebrow">{product.source}</p>
                <div className="product__title">
                  <h1>{product.name}</h1>
                </div>
                <p className="uy-hook" style={{ margin: ".2rem 0 1rem", fontSize: "1.6rem", lineHeight: 1.5, fontStyle: "italic", color: "rgba(var(--color-foreground),.75)" }}>
                  {copy.hook}
                </p>

                <div className="price price--large">
                  <div className="price__container">
                    <div className="price__regular">
                      <span className="price-item price-item--regular">Up to {priceRs(product.maxPrice)}</span>
                    </div>
                  </div>
                </div>
                <div className="product__tax caption rte">Third-party product · fulfilled by Amazon or Blinkit.</div>

                <fieldset className="js product-form__input product-form__input--pill" style={{ marginTop: "1.6rem" }}>
                  <legend className="form__label">Size</legend>
                  <input type="radio" id="size-0" name="size" value={product.size} checked readOnly />
                  <label htmlFor="size-0">{product.size}</label>
                </fieldset>

                <div className="product-form__input product-form__quantity" style={{ marginTop: "1.2rem" }}>
                  <label className="quantity__label form__label" htmlFor="pdp-qty">
                    Quantity
                  </label>
                  <div className="x-quantity-input quantity">
                    <button
                      className="quantity__button"
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                    >
                      −
                    </button>
                    <input
                      id="pdp-qty"
                      className="quantity__input"
                      type="number"
                      min={1}
                      max={10}
                      value={qty}
                      readOnly
                    />
                    <button
                      className="quantity__button"
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => setQty((q) => Math.min(10, q + 1))}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: "1.8rem",
                    padding: "1.6rem",
                    borderRadius: "1.6rem",
                    background: "linear-gradient(135deg, #f3f0fa, #e7f4f0)",
                    border: "1px solid #e2dff2",
                  }}
                >
                  <p style={{ margin: "0 0 1rem", fontSize: "1.4rem", lineHeight: 1.5, color: "#17172b" }}>
                    <strong>Not sure if you need this?</strong> Take a 1-minute face scan and we&apos;ll tell you if it fits your skin.
                  </p>
                  <Link
                    href="/pages/ai_demo"
                    className="button button--full-width button--primary"
                    style={{ textDecoration: "none" }}
                  >
                    Scan my face to see if I need it
                  </Link>
                </div>

                <div className="product-form" style={{ marginTop: "1.6rem" }}>
                  <div className="product-form__buttons">
                    <button
                      type="button"
                      className="product-form__submit button button--full-width button--primary"
                      onClick={() => addItem(product.id, qty)}
                    >
                      <span>Add to cart</span>
                    </button>
                    <a
                      href={product.amazon.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="uy-buynow button button--secondary"
                    >
                      Buy on Amazon
                    </a>
                  </div>
                  {product.blinkit && (
                    <div style={{ marginTop: "1rem" }}>
                      <a
                        href={product.blinkit.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="button button--full-width button--secondary"
                      >
                        Buy on Blinkit{!product.blinkit.inStock ? " (check stock)" : ""}
                      </a>
                    </div>
                  )}
                </div>

                <div className="uy-pb">
                  <h2 className="uy-pb__label">Helps with</h2>
                  <div className="uy-pb__chips">
                    {copy.helpsWith.map((chip) => (
                      <span key={chip} className="uy-pb__chip">
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="uy-pb">
                  <h2 className="uy-pb__label">Hero ingredients</h2>
                  <div className="uy-pb__cards">
                    {copy.heroIngredients.map((ing) => (
                      <div key={ing.name} className="uy-pb__card">
                        <h3 className="uy-pb__card-name">{ing.name}</h3>
                        <p className="uy-pb__card-text">{ing.text}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="uy-pb uy-pb--row">
                  <details className="uy-pb__item" open>
                    <summary>Description</summary>
                    <div className="uy-pb__body">
                      <p>{copy.description}</p>
                    </div>
                  </details>
                </div>

                <div className="uy-pb uy-pb--row">
                  <details className="uy-pb__item">
                    <summary>How to use</summary>
                    <div className="uy-pb__body">
                      {copy.howToUse.map((line, i) => (
                        <p key={i} style={{ margin: "0 0 0.6rem" }}>
                          {i + 1}. {line}
                        </p>
                      ))}
                    </div>
                  </details>
                </div>

                <div className="uy-pb uy-pb--row">
                  <details className="uy-pb__item">
                    <summary>For</summary>
                    <div className="uy-pb__body">
                      <p>
                        {product.bestFor}. Use: {product.when}.
                      </p>
                    </div>
                  </details>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
