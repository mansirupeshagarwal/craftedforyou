"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const FUNDAMENTALS = [
  {
    num: "01",
    title: "Cleanse",
    text: "Remove dirt, excess oil, and impurities for a clean canvas that feels soft, balanced, and ready for skincare.",
    pill: "Deep Cleanse",
    href: "/collections/cleansing",
    img: "/images/shop/fund-cleanse.webp",
    v: "1",
    style: {
      "--c-bg": "#f3fbf9",
      "--c-bg2": "#eaf7f4",
      "--c-bd": "#a9d6cf",
      "--c-arc": "#d9f0eb",
      "--c-blob": "#8fdccb",
      "--c-pill": "#2fae9b",
    } as React.CSSProperties,
  },
  {
    num: "02",
    title: "Hydrate",
    text: "Replenish moisture and strengthen your skin barrier for soft, supple, and healthy-looking skin.",
    pill: "Moisture-Lock",
    href: "/collections/hydration",
    img: "/images/shop/fund-hydrate.webp",
    v: "2",
    style: {
      "--c-bg": "#f3f0f8",
      "--c-bg2": "#f3f0f8",
      "--c-bd": "#a99bd6",
      "--c-arc": "#e4dff3",
      "--c-blob": "#d5cdeb",
      "--c-pill": "#6d63b5",
    } as React.CSSProperties,
  },
  {
    num: "03",
    title: "SPF",
    text: "Protect your skin from UVA & UVB rays, every day for healthier, brighter skin.",
    pill: "Daily Defence",
    href: "/collections/sun-protection",
    img: "/images/shop/fund-spf.webp",
    v: "0",
    style: {
      "--c-bg": "#fcfaf4",
      "--c-bg2": "#f9f6ec",
      "--c-bd": "#ddd6c3",
      "--c-arc": "#faefc8",
      "--c-blob": "#f4e3a0",
      "--c-pill": "#d9a21b",
    } as React.CSSProperties,
  },
];

export function FundamentalsSection() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setActive((a) => (a + 1) % FUNDAMENTALS.length), 6000);
    return () => clearInterval(id);
  }, [paused]);

  const progress = FUNDAMENTALS.length > 1 ? active / (FUNDAMENTALS.length - 1) : 0;

  return (
    <section id="s-uy_fundamentals" className="shopify-section section uy-section">
      <div
        className="uy-fund page-width"
        role="region"
        aria-label="Skincare Fundamentals"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="uy-fund__grid">
          <div className="uy-fund__intro">
            <div className="uy-fund__eyebrow">For everyone</div>
            <h2 className="uy-fund__heading">
              Skincare <br />
              <span>Fundamentals</span>
            </h2>
            <p className="uy-fund__text">
              The daily essentials every skin routine needs: cleanse, hydrate, and protect with SPF.
            </p>
            <div className="uy-fund__steps" role="group" aria-label="Skincare steps">
              <span className="uy-fund__line" aria-hidden="true" />
              <span
                className="uy-fund__fill"
                style={{ "--p": progress } as React.CSSProperties}
                aria-hidden="true"
              />
              {FUNDAMENTALS.map((f, idx) => (
                <button
                  key={f.num}
                  type="button"
                  className={`uy-fund__step ${idx === active ? "on" : ""} ${idx < active ? "done" : ""}`}
                  aria-pressed={idx === active}
                  onClick={() => setActive(idx)}
                >
                  <i>
                    <b>{f.num}</b>
                    <svg className="uy-fund__ck" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M5.5 12.5l4.2 4.2L18.5 7.8" pathLength={1} />
                    </svg>
                  </i>
                  {f.title}
                </button>
              ))}
            </div>
          </div>

          <div className="uy-fund__stage">
            {FUNDAMENTALS.map((f, idx) => (
              <article
                key={f.num}
                className={`uy-fund__card ${idx === active ? "on" : ""}`}
                data-v={f.v}
                tabIndex={0}
                aria-current={idx === active ? "true" : undefined}
                style={f.style}
                onClick={() => setActive(idx)}
              >
                <span className="uy-fund__arc" aria-hidden="true" />
                <div className="uy-fund__img">
                  <span className="uy-fund__blob" aria-hidden="true" />
                  <div className="uy-fund__photo">
                    <img src={f.img} alt={f.title} width={600} height={452} loading="lazy" />
                  </div>
                </div>
                <h3 className="uy-fund__t">
                  <span>{f.num}</span>
                  <span>{f.title}</span>
                </h3>
                <p className="uy-fund__p">{f.text}</p>
                <Link className="uy-fund__pill" href={f.href}>
                  {f.pill}
                </Link>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const CONCERN_CARDS = [
  { label: "Acne", href: "/collections/acne-blemishes", img: "/images/shop/concern-acne.webp" },
  { label: "Pigmentation", href: "/collections/pigmentation", img: "/images/shop/concern-pigmentation.webp" },
  { label: "Ageing", href: "/collections/ageing", img: "/images/shop/concern-ageing.webp" },
  { label: "Dullness", href: "/collections/dullness", img: "/images/shop/concern-dullness.webp" },
  { label: "Dark Circles", href: "/collections/sensitivity", img: "/images/shop/concern-dark-circles.webp" },
];

export function ConcernsCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByCard = (dir: number) => {
    const el = trackRef.current;
    if (!el) return;
    const first = el.firstElementChild as HTMLElement | null;
    const step = (first?.offsetWidth ?? 300) + 16;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  return (
    <section id="s-uy_concerns" className="shopify-section section uy-section">
      <div className="uy-cx uy-cx--ready" role="region" aria-label="Shop by Concern">
        <div className="uy-cx__head">
          <h2 className="uy-cx__heading">
            Shop by <span>Concern</span>
          </h2>
        </div>
        <div className="uy-cx__track" ref={trackRef}>
          {CONCERN_CARDS.map((c) => (
            <Link key={c.href} className="uy-cx__card on" href={c.href} aria-label={c.label}>
              <div className="uy-cx__zoom">
                <img src={c.img} alt={c.label} width={700} height={933} loading="lazy" />
              </div>
              <span className="uy-cx__chip">
                {c.label}
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M7 17L17 7M8 7h9v9" />
                </svg>
              </span>
            </Link>
          ))}
        </div>
        <div className="uy-cx__bar">
          <button type="button" className="uy-cx__a" aria-label="Previous concerns" onClick={() => scrollByCard(-1)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <button type="button" className="uy-cx__a" aria-label="Next concerns" onClick={() => scrollByCard(1)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}

export type FaqItem = { q: string; a: string };

export function FaqSection({
  id = "s-uy_faq",
  headingStart,
  headingAccent,
  sub,
  items,
  collapsible = false,
}: {
  id?: string;
  headingStart: string;
  headingAccent: string;
  sub: string;
  items: FaqItem[];
  collapsible?: boolean;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(!collapsible);

  const half = Math.ceil(items.length / 2);
  const cols = [items.slice(0, half), items.slice(half)];

  return (
    <section id={id} className="shopify-section section uy-section">
      <div className={`uy-faq ${expanded ? "uy-faq--expanded" : ""}`} id="faq">
        <div className="uy-faq__wrap">
          <div className="uy-faq__head">
            <h2 className="uy-faq__heading">
              {headingStart} <span>{headingAccent}</span>
            </h2>
            <p className="uy-faq__sub">{sub}</p>
          </div>

          <div className="uy-faq__cols">
            {cols.map((col, colIdx) => (
              <div key={colIdx} className="uy-faq__col">
                {col.map((item, i) => {
                  const idx = colIdx * half + i;
                  const isOpen = openIdx === idx;
                  const extra = collapsible && colIdx === 1;
                  return (
                    <div
                      key={item.q}
                      className={`uy-faq__item ${extra ? "uy-faq__item--extra" : ""} ${isOpen ? "open" : ""}`}
                    >
                      <h3 className="uy-faq__q">
                        <button
                          type="button"
                          className="uy-faq__btn"
                          aria-expanded={isOpen}
                          onClick={() => setOpenIdx(isOpen ? null : idx)}
                        >
                          <span>{item.q}</span>
                          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                            <line x1="3" y1="10" x2="17" y2="10" />
                            <line className="uy-faq__v" x1="10" y1="3" x2="10" y2="17" />
                          </svg>
                        </button>
                      </h3>
                      <div className="uy-faq__panel" role="region">
                        <div>
                          <div className="uy-faq__ans">
                            <p>{item.a}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {collapsible && (
            <div className="uy-faq__more">
              <button
                type="button"
                className="uy-faq__more-btn"
                aria-expanded={expanded}
                onClick={() => setExpanded((v) => !v)}
              >
                <span>{expanded ? "View less" : "View more"}</span>
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path
                    d="M2.5 5l4.5 4.5L11.5 5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
