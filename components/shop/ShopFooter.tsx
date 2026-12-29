"use client";

import Link from "next/link";
import { useState } from "react";

export default function ShopFooter() {
  const [openCol, setOpenCol] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "busy" | "done" | "err">("idle");

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("busy");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error();
      setStatus("done");
      setEmail("");
    } catch {
      setStatus("err");
    }
  };

  return (
    <section id="s-uy_footer_new" className="shopify-section shopify-section-group-footer-group uy-section">
      <footer className="uy-ft">
        <div className="uy-ft__main">
          <div className="uy-ft__grid" data-cols="2" style={{ "--uy-ft-cols": 2 } as React.CSSProperties}>
            <div className="uy-ft__brand">
              <Link href="/" className="uy-ft__logo" aria-label="Unfilter You">
                <img src="/images/unfilter-you-logo-white.png" alt="Unfilter You" width={300} height={196} loading="lazy" />
              </Link>
              <p className="uy-ft__blurb">
                Skin Intelligence, designed for Indian skin. Understand your skin before you buy.
              </p>
              <div className="uy-ft__handle">@UnfilterYou</div>
            </div>

            <div className={`uy-ft__col ${openCol === "shop" ? "open" : ""}`} data-col>
              <button
                type="button"
                className="uy-ft__col-h"
                aria-expanded={openCol === "shop"}
                onClick={() => setOpenCol(openCol === "shop" ? null : "shop")}
              >
                Shop<span className="uy-ft__pm" aria-hidden="true" />
              </button>
              <div className="uy-ft__col-b">
                <div className="uy-ft__col-bi">
                  <Link className="uy-ft__link" href="/collections/cleansing">
                    Cleanse
                  </Link>
                  <Link className="uy-ft__link" href="/collections/hydration">
                    Moisturise
                  </Link>
                  <Link className="uy-ft__link" href="/collections/sun-protection">
                    Protect
                  </Link>
                </div>
              </div>
            </div>

            <div className={`uy-ft__col ${openCol === "support" ? "open" : ""}`} data-col>
              <button
                type="button"
                className="uy-ft__col-h"
                aria-expanded={openCol === "support"}
                onClick={() => setOpenCol(openCol === "support" ? null : "support")}
              >
                Support<span className="uy-ft__pm" aria-hidden="true" />
              </button>
              <div className="uy-ft__col-b">
                <div className="uy-ft__col-bi">
                  <a
                    className="uy-ft__link"
                    href="https://craftedforyou.shop/pages/privacy-policy-1"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Privacy Policy
                  </a>
                  <a
                    className="uy-ft__link"
                    href="https://craftedforyou.shop/pages/terms-of-service"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Terms of Service
                  </a>
                  <Link className="uy-ft__link" href="/pages/website-policies-amp-faq">
                    Shipping &amp; Return Policy
                  </Link>
                  <Link className="uy-ft__link" href="/pages/faq-1">
                    FAQ
                  </Link>
                </div>
              </div>
            </div>

            <div className="uy-ft__nl">
              <p className="uy-ft__nl-h">
                Skin tips, early drops &amp; <em>zero</em> spam.
              </p>
              <form onSubmit={subscribe} className="uy-ft__form">
                <div className="uy-ft__box">
                  <input
                    id="UyFtEmail"
                    className="uy-ft__in"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    placeholder=" "
                    required
                  />
                  <label htmlFor="UyFtEmail" className="uy-ft__lbl">
                    Email
                  </label>
                  <button type="submit" className="uy-ft__go" aria-label="Subscribe" disabled={status === "busy"}>
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 14 14"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3.5 10.5l7-7M4.5 3.5h6v6" />
                    </svg>
                  </button>
                </div>
                {status === "done" && (
                  <p style={{ marginTop: "8px", fontSize: "1.3rem", color: "#fff" }}>Thanks, you&apos;re on the list.</p>
                )}
                {status === "err" && (
                  <p style={{ marginTop: "8px", fontSize: "1.3rem", color: "#ffd2d2" }}>Please enter a valid email.</p>
                )}
              </form>
            </div>
          </div>
        </div>
        <div className="uy-ft__bar">
          <span>© 2026 Unfilter You. All rights reserved.</span>
        </div>
      </footer>
    </section>
  );
}
