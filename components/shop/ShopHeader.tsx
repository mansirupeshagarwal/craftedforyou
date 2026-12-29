"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "./CartContext";

const NAV_ITEMS = [
  { label: "SHOP ALL", href: "/collections/all-products" },
  { label: "SHOP BY CONCERN", href: "/collections/acne-blemishes" },
  { label: "SKINCARE FUNDAMENTALS", href: "/collections/cleansing" },
  { label: "ARTICLES", href: "/articles" },
  { label: "CONTACT US", href: "/pages/contact" },
];

export default function ShopHeader() {
  const { count, openCart } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    setSearchOpen(false);
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  };

  return (
    <div id="s-header" className="shopify-section shopify-section-group-header-group section-header">
      <div className="header-wrapper color-scheme-1 gradient header-wrapper--border-bottom">
        <header className="header header--middle-left header--mobile-left page-width header--has-menu header--has-account">
          <div className="x-header-drawer">
            <details
              id="Details-menu-drawer-container"
              className="menu-drawer-container"
              open={menuOpen}
              onToggle={(e) => setMenuOpen((e.currentTarget as HTMLDetailsElement).open)}
            >
              <summary
                className="header__icon header__icon--menu header__icon--summary link focus-inset"
                aria-label="Menu"
              >
                <span>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" className="icon icon-hamburger" viewBox="0 0 18 16">
                    <path
                      fill="currentColor"
                      d="M1 .5a.5.5 0 1 0 0 1h15.71a.5.5 0 0 0 0-1zM.5 8a.5.5 0 0 1 .5-.5h15.71a.5.5 0 0 1 0 1H1A.5.5 0 0 1 .5 8m0 7a.5.5 0 0 1 .5-.5h15.71a.5.5 0 0 1 0 1H1a.5.5 0 0 1-.5-.5"
                    />
                  </svg>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" className="icon icon-close" viewBox="0 0 18 17">
                    <path
                      fill="currentColor"
                      d="M.865 15.978a.5.5 0 0 0 .707.707l7.433-7.431 7.579 7.282a.501.501 0 0 0 .846-.37.5.5 0 0 0-.153-.351L9.712 8.546l7.417-7.416a.5.5 0 1 0-.707-.708L8.991 7.853 1.413.573a.5.5 0 1 0-.693.72l7.563 7.268z"
                    />
                  </svg>
                </span>
              </summary>
              <div id="menu-drawer" className="gradient menu-drawer motion-reduce color-scheme-1">
                <div className="menu-drawer__inner-container">
                  <div className="menu-drawer__navigation-container">
                    <nav className="menu-drawer__navigation">
                      <ul className="menu-drawer__menu has-submenu list-menu" role="list">
                        {NAV_ITEMS.map((item) => (
                          <li key={item.href}>
                            <Link
                              href={item.href}
                              className="menu-drawer__menu-item list-menu__item link link--text focus-inset"
                              onClick={() => setMenuOpen(false)}
                            >
                              {item.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </nav>
                  </div>
                </div>
              </div>
            </details>
          </div>

          <h1 className="header__heading">
            <Link href="/" className="header__heading-link link link--text focus-inset">
              <div className="header__heading-logo-wrapper">
                <picture className="uy-header-logo">
                  <img
                    src="/images/unfilter-you-logo.png"
                    alt="Unfilter You"
                    width={92}
                    height={60}
                    className="header__heading-logo motion-reduce"
                  />
                </picture>
              </div>
            </Link>
          </h1>

          <nav className="header__inline-menu">
            <ul className="list-menu list-menu--inline" role="list">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="header__menu-item list-menu__item link link--text focus-inset">
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="header__icons header__icons--localization header-localization">
            <button
              type="button"
              className="header__icon header__icon--search link focus-inset"
              aria-label="Search"
              onClick={() => setSearchOpen((v) => !v)}
              style={{ background: "none", border: 0, cursor: "pointer" }}
            >
              <span className="svg-wrapper">
                <svg fill="none" className="icon icon-search" viewBox="0 0 18 19">
                  <path
                    fill="currentColor"
                    fillRule="evenodd"
                    d="M11.03 11.68A5.784 5.784 0 1 1 2.85 3.5a5.784 5.784 0 0 1 8.18 8.18m.26 1.12a6.78 6.78 0 1 1 .72-.7l5.4 5.4a.5.5 0 1 1-.71.7z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
            </button>

            <Link
              href="/pages/ai_demo"
              className="uy-ai-cta uy-ai-cta--gradient uy-ai-cta--m-label uy-ai-cta--shine"
              style={
                {
                  "--uy-ai-bg": "#3c57a8",
                  "--uy-ai-bg2": "#a79bcd",
                  "--uy-ai-fg": "#ffffff",
                  "--uy-ai-fs": "13px",
                  "--uy-ai-radius": "40px",
                } as React.CSSProperties
              }
            >
              <svg className="uy-ai-cta__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M10 3l1.6 5.1L16.7 10l-5.1 1.6L10 16.7l-1.6-5.1L3.3 10l5.1-1.9z" fill="currentColor" />
                <path d="M18.5 13.5l.8 2.4 2.4.8-2.4.8-.8 2.4-.8-2.4-2.4-.8 2.4-.8z" fill="currentColor" />
              </svg>
              <span className="uy-ai-cta__label uy-hide-mobile">AI Skin Analysis</span>
              <span className="uy-ai-cta__label uy-hide-desktop">Skin AI</span>
            </Link>

            <button
              type="button"
              className="header__icon header__icon--cart link focus-inset"
              id="cart-icon-bubble"
              aria-label="Cart"
              onClick={openCart}
              style={{ background: "none", border: 0, cursor: "pointer", position: "relative" }}
            >
              <span className="svg-wrapper">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" className="icon icon-cart-empty" viewBox="0 0 40 40">
                  <path
                    fill="currentColor"
                    fillRule="evenodd"
                    d="M15.75 11.8h-3.16l-.77 11.6a5 5 0 0 0 4.99 5.34h7.38a5 5 0 0 0 4.99-5.33L28.4 11.8zm0 1h-2.22l-.71 10.67a4 4 0 0 0 3.99 4.27h7.38a4 4 0 0 0 4-4.27l-.72-10.67h-2.22v.63a4.75 4.75 0 1 1-9.5 0zm8.5 0h-7.5v.63a3.75 3.75 0 1 0 7.5 0z"
                  />
                </svg>
              </span>
              {count > 0 && (
                <div className="cart-count-bubble">
                  <span aria-hidden="true">{count}</span>
                  <span className="visually-hidden">{count} items</span>
                </div>
              )}
            </button>
          </div>
        </header>

        {searchOpen && (
          <div
            className="search-modal modal__content gradient"
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(31,42,77,0.45)", display: "flex", alignItems: "flex-start", justifyContent: "center", paddingTop: "8rem" }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setSearchOpen(false);
            }}
          >
            <div className="search-modal__content" style={{ background: "#fff", width: "min(68rem, 92vw)", padding: "2rem", borderRadius: "1.6rem", display: "flex", gap: "1rem", alignItems: "center" }}>
              <form onSubmit={submitSearch} role="search" className="search search-modal__form" style={{ flex: 1 }}>
                <div className="field">
                  <input
                    className="search__input field__input"
                    id="Search-In-Modal-1"
                    type="search"
                    name="q"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search"
                    autoFocus
                  />
                  <label className="field__label" htmlFor="Search-In-Modal-1">
                    Search products or concerns
                  </label>
                  <button className="search__button field__button" aria-label="Search" type="submit">
                    <span className="svg-wrapper">
                      <svg fill="none" className="icon icon-search" viewBox="0 0 18 19">
                        <path
                          fill="currentColor"
                          fillRule="evenodd"
                          d="M11.03 11.68A5.784 5.784 0 1 1 2.85 3.5a5.784 5.784 0 0 1 8.18 8.18m.26 1.12a6.78 6.78 0 1 1 .72-.7l5.4 5.4a.5.5 0 1 1-.71.7z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </span>
                  </button>
                </div>
              </form>
              <button
                type="button"
                className="search-modal__close-button modal__close-button link link--text focus-inset"
                aria-label="Close"
                onClick={() => setSearchOpen(false)}
              >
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
          </div>
        )}
      </div>
    </div>
  );
}
