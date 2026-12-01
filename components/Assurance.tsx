import Image from "next/image";
import { promises } from "@/lib/content";

export default function Assurance() {
  return (
    <section className="promise" aria-labelledby="assured-heading">
      <div className="promise__banner">
        <div className="promise__photo">
          <Image
            src="/images/dermatologist.jpg"
            alt="Dr. Ananya Mehta, dermatologist, with a badge reading 26+ years of experience"
            width={1066}
            height={724}
            sizes="(max-width: 749px) 100vw, 50vw"
          />
        </div>

        <div className="promise__copy">
          <p className="promise__eyebrow">
            <span aria-hidden /> Less hype. More skin science.
          </p>
          <h2 id="assured-heading" className="promise__heading">
            Dermatologically
            <strong>Assured</strong>
          </h2>
          <p className="promise__lead">
            Our skincare recommendations are guided and validated by Dr. Ananya Mehta, a renowned dermatologist with 26+
            years of experience in clinical and cosmetic dermatology.
          </p>
        </div>
      </div>

      <div className="promise__points">
        {promises.map((p) => (
          <div key={p.num} className="promise__point">
            <span className="promise__num">{p.num}</span>
            <h3 className="promise__title">{p.title}</h3>
            <p className="promise__text">{p.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
