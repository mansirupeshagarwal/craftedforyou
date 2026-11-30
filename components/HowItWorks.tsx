import Image from "next/image";
import Link from "next/link";
import { steps } from "@/lib/content";

export default function HowItWorks() {
  return (
    <section className="hiw" aria-labelledby="hiw-heading">
      <div className="hiw__header page-width">
        <div>
          <span className="hiw__pill">How it works</span>
          <h2 id="hiw-heading" className="hiw__heading">
            A routine that moves with you.
          </h2>
          <p className="hiw__sub">From your first scan to your next check-in.</p>
        </div>
        <Link href="/analyze" className="btn btn--gradient">
          Start my skin scan <span aria-hidden>→</span>
        </Link>
      </div>

      <ol className="hiw__list">
        {steps.map((s) => (
          <li key={s.src} className="hiw__item">
            <Image src={s.src} alt={s.alt} width={490} height={490} sizes="(max-width: 749px) 78vw, 32vw" />
          </li>
        ))}
      </ol>
    </section>
  );
}
