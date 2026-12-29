"use client";

import Link from "next/link";
import { useEffect } from "react";
import { amazonCart, getProduct, productImage } from "@/lib/market/catalog";
import { priceRs } from "@/lib/shop/collections";
import { useCart } from "./CartContext";

export default function CartDrawer() {
  const { items, open, closeCart, setQty, removeItem } = useCart();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closeCart]);

  const resolved = items
    .map((item) => {
      const product = getProduct(item.id);
      return product ? { ...item, product } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const isEmpty = resolved.length === 0;
  const total = resolved.reduce((sum, x) => sum + x.product.maxPrice * x.qty, 0);
  const amz = amazonCart(
    resolved.map((x) => x.product),
    Object.fromEntries(resolved.map((x) => [x.product.id, x.qty])),
  );

  return (
    <div className={`x-cart-drawer drawer ${open ? "active" : ""} ${isEmpty ? "is-empty" : ""}`}>
      <div id="CartDrawer" className="cart-drawer">
        <div id="CartDrawer-Overlay" className="cart-drawer__overlay" onClick={closeCart} />
        <div
          className="drawer__inner gradient color-scheme-1"
          role="dialog"
          aria-modal="true"
          aria-label="Your cart"
          tabIndex={-1}
        >
          {isEmpty ? (
            <div className="drawer__inner-empty">
              <div className="cart-drawer__warnings center">
                <div className="cart-drawer__empty-content">
                  <h2 className="cart__empty-text">Your cart is empty</h2>
                  <button className="drawer__close" type="button" onClick={closeCart} aria-label="Close">
                    <span className="svg-wrapper">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" className="icon icon-close" viewBox="0 0 18 17">
                        <path
                          fill="currentColor"
                          d="M.865 15.978a.5.5 0 0 0 .707.707l7.433-7.431 7.579 7.282a.501.501 0 0 0 .846-.37.5.5 0 0 0-.153-.351L9.712 8.546l7.417-7.416a.5.5 0 1 0-.707-.708L8.991 7.853 1.413.573a.5.5 0 1 0-.693.72l7.563 7.268z"
                        />
                      </svg>
                    </span>
                  </button>
                  <Link href="/collections/all-products" className="button" onClick={closeCart}>
                    Continue shopping
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="drawer__header">
                <h2 className="drawer__heading">Your cart</h2>
                <button className="drawer__close" type="button" onClick={closeCart} aria-label="Close">
                  <span className="svg-wrapper">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" className="icon icon-close" viewBox="0 0 18 17">
                      <path
                        fill="currentColor"
                        d="M.865 15.978a.5.5 0 0 0 .707.707l7.433-7.431 7.579 7.282a.501.501 0 0 0 .846-.37.5.5 0 0 0-.153-.351L9.712 8.546l7.417-7.416a.5.5 0 1 0-.707-.708L8.991 7.853 1.413.573a.5.5 0 1 0-.693.72l7.563 7.268z"
                      />
                    </svg>
                  </span>
                </button>
              </div>

              <div className="x-cart-drawer-items">
                <div className="drawer__contents">
                  <table className="cart-items" role="table">
                    <tbody>
                      {resolved.map(({ product, qty }) => (
                        <tr key={product.id} className="cart-item" role="row">
                          <td className="cart-item__media" role="cell">
                            <Link href={`/products/${product.id}`} onClick={closeCart}>
                              <img
                                className="cart-item__image"
                                src={productImage(product.id)}
                                alt={product.name}
                                width={80}
                                height={80}
                                style={{ borderRadius: "8px", objectFit: "contain", background: "#f4f1f8" }}
                              />
                            </Link>
                          </td>
                          <td className="cart-item__details" role="cell">
                            <Link
                              href={`/products/${product.id}`}
                              className="cart-item__name h4 break"
                              onClick={closeCart}
                            >
                              {product.name}
                            </Link>
                            <div className="product-option">{product.size}</div>
                            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "6px" }}>
                              <a
                                href={product.amazon.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="link underlined-link"
                                style={{ fontSize: "1.2rem" }}
                              >
                                Amazon
                              </a>
                              {product.blinkit && (
                                <a
                                  href={product.blinkit.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="link underlined-link"
                                  style={{ fontSize: "1.2rem" }}
                                >
                                  Blinkit{!product.blinkit.inStock ? " (check stock)" : ""}
                                </a>
                              )}
                            </div>
                          </td>
                          <td className="cart-item__totals right" role="cell">
                            <span className="price price--end">Up to {priceRs(product.maxPrice * qty)}</span>
                          </td>
                          <td className="cart-item__quantity" role="cell">
                            <div className="cart-item__quantity-wrapper" style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                              <div className="x-quantity-input quantity cart-quantity">
                                <button
                                  className="quantity__button"
                                  type="button"
                                  aria-label={`Decrease quantity for ${product.name}`}
                                  onClick={() => setQty(product.id, qty - 1)}
                                >
                                  −
                                </button>
                                <input
                                  className="quantity__input"
                                  type="number"
                                  value={qty}
                                  min={1}
                                  max={10}
                                  readOnly
                                  aria-label="Quantity"
                                />
                                <button
                                  className="quantity__button"
                                  type="button"
                                  aria-label={`Increase quantity for ${product.name}`}
                                  onClick={() => setQty(product.id, qty + 1)}
                                >
                                  +
                                </button>
                              </div>
                              <button
                                type="button"
                                className="button button--tertiary"
                                style={{ minWidth: "auto", minHeight: "3.2rem", padding: "0 0.8rem", fontSize: "1.2rem" }}
                                onClick={() => removeItem(product.id)}
                                aria-label={`Remove ${product.name}`}
                              >
                                Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="drawer__footer">
                <div className="cart-drawer__footer">
                  <div className="totals" role="status">
                    <h2 className="totals__total">Estimated total</h2>
                    <p className="totals__total-value">Up to {priceRs(total)}</p>
                  </div>
                  <small className="tax-note caption-large rte">
                    Opens Amazon cart with {amz.items.length} of {resolved.length} item{resolved.length === 1 ? "" : "s"}.
                    {amz.left.length > 0 && ` Buy ${amz.left.map((p) => p.name).join(" and ")} via its Amazon link above.`}
                    {" "}For Blinkit, use each item&apos;s Blinkit link.
                  </small>
                </div>
                <div className="cart__ctas">
                  {amz.items.length > 0 ? (
                    <a
                      href={amz.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      id="CartDrawer-Checkout"
                      className="cart__checkout-button button"
                    >
                      Check out on Amazon
                    </a>
                  ) : (
                    <button type="button" id="CartDrawer-Checkout" className="cart__checkout-button button" disabled>
                      Open Amazon links above
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
