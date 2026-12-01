import Link from "next/link";
import { heroSteps } from "@/lib/content";
import { ChartIcon, ScanIcon, SparkleIcon } from "./Icons";

const video = "/images/hero.mp4";
const poster = "/images/hero.jpg";
const stepIcons = [ScanIcon, SparkleIcon, ChartIcon];

export default function Hero() {
  return (
    <section className="hero" aria-label="Good skin is personal">
      <div className="hero__inner">
        <div className="hero__stage">
          <video
            className="hero__video"
            src={video}
            poster={poster}
            autoPlay
            muted
            loop
            playsInline
          />
        </div>

        <div className="hero__text">
          <h1 className="hero__heading">
            Good skin is <span className="hero__accent">personal.</span>
          </h1>
          <p className="hero__sub">Scan your skin. Get AI insights. Find a routine that’s yours.</p>
          <Link href="/analyze" className="btn btn--primary">
            <ScanIcon />
            Get my free skin scan →
          </Link>
        </div>

        <ul className="hero__steps">
          {heroSteps.map((s, i) => {
            const Icon = stepIcons[i];
            return (
              <li key={s.title} className="hero__step">
                <span className="hero__step-icon">
                  <Icon size={22} />
                </span>
                <span className="hero__step-body">
                  <strong>{s.title}</strong>
                  <span>{s.text}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
