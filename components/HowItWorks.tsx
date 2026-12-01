import Link from "next/link";
import { steps } from "@/lib/content";

export default function HowItWorks() {
  return (
    <section className="hiw" aria-labelledby="hiw-heading">
      <div className="hiw__inner page-width">
        <span className="hiw__pill">How it works</span>
        <h2 id="hiw-heading" className="hiw__heading">
          From selfie to skincare.
        </h2>
        <p className="hiw__sub">A little skin science. A little about you. A routine that&apos;s actually yours.</p>

        <ol className="hiw__grid">
          {steps.map((s) => (
            <li key={s.num} className="hiw__card">
              <span className="hiw__num">{s.num}</span>
              <h3 className="hiw__title">{s.title}</h3>
              <p className="hiw__text">{s.text}</p>
            </li>
          ))}
        </ol>

        <Link href="/analyze" className="btn btn--gradient hiw__cta">
          Let&apos;s meet your skin <span aria-hidden>→</span>
        </Link>
      </div>
    </section>
  );
}
