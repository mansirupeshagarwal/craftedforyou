import { howSteps } from "@/lib/content";

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#f0a92e" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#6d639b" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    </svg>
  );
}

function ShieldIcon({ color = "#d0588a" }: { color?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

// Visual for each card, in the same order as howSteps.
const visuals = [
  // 01: face scan with chips and a scan button
  <div key="scan" className="scanviz">
    <img src="/images/how-it-works/scan-face.jpg" alt="" />
    <span className="scanviz__frame">
      <i />
      <i />
      <i />
      <i />
    </span>
    <span className="scanviz__line" />
    <div className="scanviz__chips">
      <span className="scanviz__chip">Pores</span>
      <span className="scanviz__chip">Radiance</span>
      <span className="scanviz__chip">Texture</span>
    </div>
    <span className="scanviz__btn">Skin scan</span>
  </div>,

  // 02: morning and evening pills over three products on plinths
  <div key="routine" className="routine">
    <div className="routine__pills">
      <span className="routine__pill routine__pill--am">
        <SunIcon />
        AM Routine
      </span>
      <span className="routine__pill routine__pill--pm">
        <MoonIcon />
        PM Routine
      </span>
    </div>
    <span className="routine__plinth" />
    <div className="routine__products">
      <img src="/images/how-it-works/routine-wash.png" alt="Fresh Balance Daily Face Wash" />
      <img src="/images/how-it-works/routine-serum.png" alt="Super Hydrating Serum" />
      <img src="/images/how-it-works/routine-cream.png" alt="Firm & Bounce Peptide Cream" />
    </div>
  </div>,

  // 03: before and after photos with the refund pill
  <div key="checkin" className="checkin">
    <div className="checkin__photos">
      <figure className="checkin__photo">
        <img src="/images/how-it-works/checkin-before.webp" alt="" />
        <figcaption>Day 1</figcaption>
      </figure>
      <span className="checkin__arrow" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
      <figure className="checkin__photo">
        <img src="/images/how-it-works/checkin-after.webp" alt="" />
        <figcaption>Week 6</figcaption>
      </figure>
    </div>
    <div className="checkin__pill">
      <ShieldIcon color="#fff" />
      <span>No improvement? Full refund.</span>
    </div>
  </div>,
];

export default function HowItWorks() {
  return (
    <section className="hiw" aria-labelledby="hiw-heading">
      <div className="page-width">
        <h2 id="hiw-heading" className="hiw__heading">
          From selfie to skincare.
        </h2>

        <ol className="hiw__grid">
          {howSteps.map((s, i) => (
            <li key={s.num} className="hiw__card">
              <div className="hiw__top">
                <span className="hiw__num">{s.num}</span>
                <h3 className="hiw__title">{s.title}</h3>
              </div>
              <div className="hiw__visual">{visuals[i]}</div>
              <p className="hiw__text">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
