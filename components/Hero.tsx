import Link from "next/link";
import { heroStats } from "@/lib/content";
import { ScanIcon } from "./Icons";

type HeroProps = {
  /** Video and poster for both breakpoints. Defaults to the homepage clip. */
  video?: string;
  poster?: string;
};

export default function Hero({ video = "/images/hero-desktop.mp4", poster = "/images/hero-desktop.jpg" }: HeroProps) {
  return (
    <section className="hero" aria-label="Unlock your skin potential">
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
            Unlock your skin
            <br />
            <span className="hero__accent">potential</span>
          </h1>
          <p className="hero__sub">Personalised insights for your unique skin.</p>
          <Link href="/analyze" className="btn btn--primary">
            <ScanIcon />
            Analyze my skin
          </Link>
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
