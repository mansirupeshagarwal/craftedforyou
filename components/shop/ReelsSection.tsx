"use client";

import Link from "next/link";
import { useRef } from "react";

/** Add `url` (Instagram or YouTube link) to a reel and its card gets a play button. */
const REELS: { img: string; title: string; url?: string }[] = [
  { img: "1-1", title: "Before you buy another skincare product" },
  { img: "2-1", title: "Glass skin begins with understanding your skin" },
  { img: "3-1", title: "For years, my biggest skin concern" },
  { img: "4-1", title: "Andaaze se skincare? Band." },
  { img: "1-2", title: "POV: an AI told me what my skin actually needs" },
  { img: "2-2", title: "I asked AI how to get glass skin" },
  { img: "3-2", title: "I never understood what my skin actually needs" },
  { img: "4-2", title: "Skin ko kya chahiye, pata hi nahi tha?" },
];

export default function ReelsSection() {
  const track = useRef<HTMLDivElement>(null);
  const move = (dir: number) => {
    const el = track.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (el && card) el.scrollBy({ left: dir * (card.offsetWidth + 18), behavior: "smooth" });
  };

  return (
    <section id="s-uy_reels" className="shopify-section section uy-rl">
      <div className="uy-ed__head">
        <span className="uy-ed__eyebrow">Reels</span>
        <h2 className="uy-ed__heading">
          Real skin, <span>unfiltered.</span>
        </h2>
        <p className="uy-ed__sub">Real people, one free skin scan.</p>
      </div>
      <div className="uy-rl__track" ref={track}>
        {REELS.map((r) => {
          const cover = (
            <>
              <img src={`/images/reels/${r.img}.webp`} alt={r.title} width={576} height={1024} loading="lazy" />
              {r.url && <span className="uy-rl__play" aria-hidden="true">&#9654;</span>}
            </>
          );
          return r.url ? (
            <a key={r.img} className="uy-rl__card" href={r.url} target="_blank" rel="noopener noreferrer">
              {cover}
            </a>
          ) : (
            <Link key={r.img} className="uy-rl__card" href="/pages/ai_demo">
              {cover}
            </Link>
          );
        })}
      </div>
      <div className="uy-cx__bar">
        <button type="button" className="uy-cx__a" aria-label="Previous reels" onClick={() => move(-1)}>
          &larr;
        </button>
        <Link className="uy-ed__btn" href="/pages/ai_demo">
          Try the free scan
        </Link>
        <button type="button" className="uy-cx__a" aria-label="Next reels" onClick={() => move(1)}>
          &rarr;
        </button>
      </div>
    </section>
  );
}
