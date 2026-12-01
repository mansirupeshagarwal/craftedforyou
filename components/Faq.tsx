"use client";

import { useState } from "react";
import { faqs } from "@/lib/content";
import { PlusIcon } from "./Icons";

export default function Faq() {
  const [open, setOpen] = useState<number | null>(null);
  const half = Math.ceil(faqs.length / 2);
  const columns = [faqs.slice(0, half), faqs.slice(half)];

  return (
    <section id="faq" className="faq" aria-labelledby="faq-heading">
      <div className="faq__wrap">
        <h2 id="faq-heading" className="faq__heading">
          We&apos;re <em>answerable!</em>
        </h2>
        <p className="faq__sub">Your skin is unique. Your skincare should be too.</p>

        <div className="faq__cols">
          {columns.map((col, c) => (
            <div key={c} className="faq__col">
              {col.map((item, i) => {
                const idx = c * half + i;
                const isOpen = open === idx;
                return (
                  <div key={item.q} className={`faq__item${isOpen ? " is-open" : ""}`}>
                    <h3>
                      <button
                        className="faq__q"
                        aria-expanded={isOpen}
                        aria-controls={`faq-${idx}`}
                        onClick={() => setOpen(isOpen ? null : idx)}
                      >
                        {item.q}
                        <PlusIcon />
                      </button>
                    </h3>
                    <div id={`faq-${idx}`} role="region" className="faq__panel">
                      <p>{item.a}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
