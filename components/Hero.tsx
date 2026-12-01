import Link from "next/link";
import { heroStats } from "@/lib/content";
import { ScanIcon } from "./Icons";

const video = "/images/hero.mp4";
const poster = "/images/hero.jpg";

export default function Hero() {
  return (
    <section className="hero" aria-label="Good skin starts with knowing yours">
      <video
        className="hero__video hero__video--desktop"
        src={video}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
      />
      <video
        className="hero__video hero__video--mobile"
        src={video}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
      />
      <div className="hero__fade" />

      <div className="hero__content page-width">
        <div className="hero__text">
          <p className="eyebrow">Skincare, but smarter.</p>
          <h1 className="hero__heading">
            Good skin starts with knowing <span className="hero__accent">yours.</span>
          </h1>
          <p className="hero__sub">Scan your skin. Understand what it needs. Get a routine made for you.</p>
          <Link href="/analyze" className="btn btn--primary">
            <ScanIcon />
            Get my free skin scan →
          </Link>
          <p className="hero__note">No guesswork. Just personalised skincare.</p>
        </div>

        <ul className="hero__stats">
          {heroStats.map((s) => (
            <li key={s.value} className="hero__stat">
              <strong>{s.value}</strong>
              <span>
                {s.label[0]}
                <br />
                {s.label[1]}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
