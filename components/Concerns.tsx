"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { concerns } from "@/lib/content";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "./Icons";

export default function Concerns() {
  const track = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      const count = max <= 1 ? 1 : Math.ceil(max / el.clientWidth) + 1;
      setPages(count);
      setPage(max <= 1 ? 0 : Math.round((el.scrollLeft / max) * (count - 1)));
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const goTo = (p: number) => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    el.scrollTo({ left: pages > 1 ? (max * p) / (pages - 1) : 0, behavior: "smooth" });
  };

  return (
    <section id="concerns" className="cx" aria-labelledby="cx-heading">
      <h2 id="cx-heading" className="cx__heading">
        Shop by <em>Concern</em>
      </h2>

      <div className="cx__track" ref={track}>
        {concerns.map((c) => (
          <a key={c.label} href={c.href} className="cx__card">
            <Image src={c.img} alt={`${c.label} concern`} fill sizes="(max-width: 749px) 75vw, 24vw" />
            <span className="cx__chip">
              {c.label} <ArrowUpRight />
            </span>
          </a>
        ))}
      </div>

      {pages > 1 && (
        <div className="cx__bar">
          <button className="cx__arrow" aria-label="Previous concerns" disabled={page === 0} onClick={() => goTo(page - 1)}>
            <ChevronLeft />
          </button>
          <div className="cx__dots">
            {Array.from({ length: pages }, (_, i) => (
              <button
                key={i}
                className={`cx__dot${i === page ? " is-active" : ""}`}
                aria-label={`Go to page ${i + 1}`}
                onClick={() => goTo(i)}
              />
            ))}
          </div>
          <button
            className="cx__arrow"
            aria-label="Next concerns"
            disabled={page === pages - 1}
            onClick={() => goTo(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </section>
  );
}
