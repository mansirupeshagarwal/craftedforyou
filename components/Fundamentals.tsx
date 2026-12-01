"use client";

import Image from "next/image";
import { useState } from "react";
import { fundamentals } from "@/lib/content";

export default function Fundamentals() {
  const [active, setActive] = useState(0);
  const progress = (active / (fundamentals.length - 1)) * 100;

  return (
    <section id="fundamentals" className="fund" aria-labelledby="fund-heading">
      <div className="fund__grid page-width">
        <div className="fund__intro">
          <p className="eyebrow">Stop buying skincare blindly.</p>
          <h2 id="fund-heading" className="fund__heading">
            Skincare <em>Fundamentals</em>
          </h2>
          <p className="fund__text">
            The daily essentials every skin routine needs: cleanse, hydrate, and protect with SPF.
          </p>

          <div className="fund__steps">
            <span className="fund__line">
              <span className="fund__fill" style={{ width: `${progress}%` }} />
            </span>
            {fundamentals.map((f, i) => (
              <button
                key={f.num}
                className={`fund__step${i === active ? " is-active" : ""}`}
                aria-pressed={i === active}
                onClick={() => setActive(i)}
              >
                <span className="fund__dot">{f.num}</span>
                <span className="fund__label">{f.step}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="fund__stage">
          {fundamentals.map((f, i) => (
            <article
              key={f.num}
              className={`fund__card fund__card--${f.theme}${i === active ? " is-active" : ""}`}
              onMouseEnter={() => setActive(i)}
              onClick={() => setActive(i)}
            >
              <div className="fund__photo">
                <span className="fund__blob" />
                <Image src={f.img} alt="" width={256} height={193} />
              </div>
              <h3 className="fund__title">
                <span>{f.num}</span> {f.title}
              </h3>
              <p className="fund__p">{f.text}</p>
              <span className="fund__arc" />
              <a href="#concerns" className="fund__pill">
                {f.pill}
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
