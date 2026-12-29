import Link from "next/link";
import { ConcernsCarousel, FaqSection, FundamentalsSection, type FaqItem } from "@/components/shop/HomeSections";
import { JournalSection } from "@/components/shop/Journal";
import ReelsSection from "@/components/shop/ReelsSection";
import StarterCombos from "@/components/shop/StarterCombos";

const HOME_FAQS: FaqItem[] = [
  {
    q: "What is Unfilter You?",
    a: "Skin Intelligence guidance designed for Indian skin. The idea is simple: understand your skin before you buy.",
  },
  {
    q: "How does the skin analysis work?",
    a: "AI Skin Analysis starts with a face scan, then a few quick safety questions. You get a full routine matched to your skin.",
  },
  {
    q: "How do I choose products for my skin type?",
    a: "Start with the scan, or shop by concern. Every routine begins with cleanse, hydrate, and SPF, then adds what your skin actually needs.",
  },
  {
    q: "Are the products suitable for sensitive skin?",
    a: "Our decision rules swap in gentler cleansers, serums and sunscreens when you tell us your skin is sensitive.",
  },
  {
    q: "How soon will I see results?",
    a: "Check in at 6 weeks. That is the point where a consistent routine should have had time to show a change.",
  },
  {
    q: "Where do I buy the recommended products?",
    a: "Every product links straight to Amazon and Blinkit. You can also add your whole routine to an Amazon cart in one tap.",
  },
  {
    q: "What is the returns policy?",
    a: "Orders are fulfilled by Amazon or Blinkit, so delivery timing and returns follow the retailer you order from.",
  },
  {
    q: "When should I see a dermatologist instead?",
    a: "If you are under 18, pregnant or breastfeeding, on a prescription, or have severe breakouts, heavy pigmentation or changing marks, our rules route you to a dermatologist first.",
  },
];

export default function HomePage() {
  return (
    <>
      <section id="s-slideshow_kwAAXA" className="shopify-section section">
        <div className="uy-hero uy-spaced uy-hero--custom-h uy-hero--custom-h-m">
          <div className="x-slideshow-component slider-mobile-gutter" role="region" aria-label="Unfilter You hero">
            <div className="slideshow banner banner--medium grid grid--1-col slider slider--everywhere">
              <div className="slideshow__slide grid__item grid--1-col slider__slide" id="Slide-slideshow_kwAAXA-1">
                <div className="slideshow__media banner__media media">
                  <div className="uy-hero__video">
                    <video
                      playsInline
                      autoPlay
                      loop
                      muted
                      preload="metadata"
                      poster="/images/shop/hero.webp"
                    >
                      <source src="/images/shop/hero.mp4" type="video/mp4" />
                    </video>
                  </div>
                </div>
                <div className="slideshow__text-wrapper banner__content banner__content--bottom-left page-width banner--desktop-transparent">
                  <div className="slideshow__text banner__box content-container content-container--full-width-mobile color-scheme-1 gradient slideshow__text--left slideshow__text-mobile--center">
                    <h2 className="banner__heading inline-richtext h1 uy-hero__heading uy-hero__heading--duo">
                      Good skin is
                      <br />
                      <span className="uy-hero__accent">personal.</span>
                    </h2>
                    <div className="banner__text rte uy-hero__sub">
                      <p>Scan your skin. Get AI insights. Find a routine that&apos;s yours.</p>
                    </div>
                    <div className="banner__buttons">
                      <Link href="/pages/ai_demo" className="button button--primary uy-hero__cta">
                        <svg
                          viewBox="0 0 306 306"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="22"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M125 26H78A50 50 0 0 0 28 76V125M175 26H228A50 50 0 0 1 278 76V125M28 175V228A50 50 0 0 0 78 278H125M278 175V228A50 50 0 0 1 228 278H175" />
                          <ellipse cx="112" cy="128" rx="4" ry="10" fill="currentColor" />
                          <ellipse cx="194" cy="128" rx="4" ry="10" fill="currentColor" />
                          <path d="M112 196Q153 224 194 196" />
                        </svg>
                        Get my free skin scan
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="uy-hero__stats">
            <div className="uy-hero__stat">
              <div className="uy-hero__stat-v">17</div>
              <div className="uy-hero__stat-l">
                Curated
                <br />
                products
              </div>
            </div>
            <div className="uy-hero__stat">
              <div className="uy-hero__stat-v">94%</div>
              <div className="uy-hero__stat-l">
                Accuracy
                <br />
                results
              </div>
            </div>
            <div className="uy-hero__stat">
              <div className="uy-hero__stat-v">100%</div>
              <div className="uy-hero__stat-l">
                Derm
                <br />
                guided
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="s-uy_image_strip" className="shopify-section section uy-section">
        <div className="uy-strip uy-spaced color-scheme-1 gradient uy-strip--bg uy-strip--fade uy-strip--enlarge">
          <div className="page-width">
            <div className="uy-hiw__header uy-strip__hiw">
              <div className="uy-hiw__intro">
                <span className="uy-hiw__pill">How it works</span>
                <h2 className="uy-hiw__heading">A routine that moves with you.</h2>
                <p className="uy-hiw__sub">From your first scan to your next check-in.</p>
              </div>
              <div className="uy-hiw__cta uy-hide-mobile">
                <Link className="uy-hiw__btn" href="/pages/ai_demo">
                  Start my skin scan<span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </div>

            <ul className="uy-strip__list uy-strip__list--scroll-m" role="list">
              {[1, 2, 3, 4].map((n) => (
                <li key={n} className="uy-strip__item">
                  <span className="uy-strip__media">
                    <picture className="uy-picture">
                      <img
                        src={`/images/shop/step-0${n}.webp`}
                        alt={`Step 0${n}`}
                        width={490}
                        height={490}
                        loading="lazy"
                        className="uy-strip__img"
                      />
                    </picture>
                  </span>
                </li>
              ))}
            </ul>

            <div className="uy-hiw__cta uy-hiw__cta--m uy-strip__hiw-cta uy-hide-desktop">
              <Link className="uy-hiw__btn" href="/pages/ai_demo">
                Start my skin scan<span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <FundamentalsSection />
      <StarterCombos />
      <ConcernsCarousel />
      <ReelsSection />

      <section id="s-uy_promise" className="shopify-section uy-promise-banner">
        <div
          className="uyp uy-spaced"
          style={
            {
              "--uyp-r": "40px",
              "--uyp-rm": "24px",
              "--uyp-h": "380px",
              "--uyp-hm": "300px",
              "--uyp-bg": "#2b3a67",
              "--uyp-shade": "#2b3a67",
              "--uyp-op": "0.55",
              "--uyp-fg": "#ffffff",
              "--uyp-hs": "7.2rem",
              "--uyp-hsm": "3.6rem",
              "--uyp-accent": "#4d60a7",
              "--uyp-title": "#1f2a4d",
              "--uyp-text": "#5b6073",
              "--uyp-cols": 3,
            } as React.CSSProperties
          }
        >
          <div className="uy-derm">
            <div className="uy-derm__photo">
              <img
                src="/images/shop/dr-reshma-ahuja.webp"
                alt="Dr. Reshma Ahuja, Dermatologist"
                width={648}
                height={520}
                loading="lazy"
              />
            </div>
            <div className="uy-derm__copy">
              <span className="uy-ed__eyebrow">Expert care &middot; Real results</span>
              <h2 className="uy-derm__heading">
                Dermatologist <span>guided.</span>
              </h2>
              <p className="uy-derm__text">
                Our skincare logic is built with <strong>Dr. Reshma Ahuja</strong>, a Gold Medalist dermatologist in
                Mumbai with 26+ years of clinical experience in Indian skin.
              </p>
              <a
                className="uy-derm__link"
                href="https://drreshmaahuja.com/"
                target="_blank"
                rel="noopener noreferrer"
              >
                About Dr. Reshma Ahuja &rarr;
              </a>
            </div>
          </div>
          <div className="uyp__points">
            <div className="uyp__point">
              <span className="uyp__num">01</span>
              <h3 className="uyp__title">Our promise</h3>
              <p className="uyp__text">We promise to bring you the best for your skin. Thoughtful skincare for your skin.</p>
            </div>
            <div className="uyp__point">
              <span className="uyp__num">02</span>
              <h3 className="uyp__title">26+ years of experience</h3>
              <p className="uyp__text">Our routine logic is built with 26+ years of dermatology experience.</p>
            </div>
            <div className="uyp__point">
              <span className="uyp__num">03</span>
              <h3 className="uyp__title">Curated &amp; vetted</h3>
              <p className="uyp__text">17 trusted third-party picks, matched to your skin and available on Amazon &amp; Blinkit.</p>
            </div>
          </div>
        </div>
      </section>

      <JournalSection />

      <FaqSection
        headingStart="We're"
        headingAccent="answerable!"
        sub="Honest answers about the scan and routine"
        items={HOME_FAQS}
        collapsible
      />
    </>
  );
}
