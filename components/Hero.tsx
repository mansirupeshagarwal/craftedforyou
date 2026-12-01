import Link from "next/link";
import { heroStats } from "@/lib/content";
import { ScanIcon } from "./Icons";

const video = "/images/hero.mp4";
const poster = "/images/hero.jpg";

export default function Hero() {
  return (
    <section className="hero" aria-label="Your skin, decoded">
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
          <h1 className="hero__heading">
            Your skin,
            <br />
            <span className="hero__accent">decoded.</span>
          </h1>
          <p className="hero__sub">One selfie. A real read on your skin. A routine built for you, not the internet.</p>
          <Link href="/analyze" className="btn btn--primary">
            <ScanIcon />
            Scan my skin
          </Link>
          <p className="hero__note">One selfie and your phone number. That&apos;s it.</p>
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
