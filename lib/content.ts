export const navLinks = [
  { label: "Shop all", href: "/#concerns" },
  { label: "Shop by concern", href: "/#concerns" },
  { label: "Skincare fundamentals", href: "/#fundamentals" },
  { label: "Contact us", href: "#footer" },
];

export const heroStats = [
  { value: "20+", label: ["Skincare", "formulas"] },
  { value: "94%", label: ["Accuracy", "results"] },
  { value: "100%", label: ["Derm", "developed"] },
];

export const steps = [
  { src: "/images/step-01.png", alt: "01 Scan your skin: pores, radiance and texture" },
  { src: "/images/step-02.png", alt: "02 Tell us about your day: sun, sleep and digestion" },
  { src: "/images/step-03.png", alt: "03 Get your routine: AM and PM routine" },
  { src: "/images/step-04.png", alt: "04 Check in at 6 weeks: no improvement, full refund" },
];

export const fundamentals = [
  {
    num: "01",
    title: "Cleanse",
    step: "Cleanse",
    text: "Remove dirt, excess oil, and impurities for a clean canvas that feels soft, balanced, and ready for skincare.",
    pill: "Deep Cleanse",
    img: "/images/fund-cleanse.webp",
    theme: "mint",
  },
  {
    num: "02",
    title: "Hydrate",
    step: "Hydrate",
    text: "Replenish moisture and strengthen your skin barrier for soft, supple, and healthy-looking skin.",
    pill: "Moisture-Lock",
    img: "/images/fund-hydrate.webp",
    theme: "lilac",
  },
  {
    num: "03",
    title: "SPF",
    step: "SPF",
    text: "Protect your skin from UVA & UVB rays, every day for healthier, brighter skin.",
    pill: "Daily Defence",
    img: "/images/fund-spf.webp",
    theme: "sand",
  },
] as const;

export const concerns = [
  { label: "Acne", img: "/images/concern-acne.png" },
  { label: "Pigmentation", img: "/images/concern-pigmentation.png" },
  { label: "Ageing", img: "/images/concern-ageing.png" },
  { label: "Dullness", img: "/images/concern-dullness.png" },
  { label: "Dark Circles", img: "/images/concern-dark-circles.png" },
];

export const promises = [
  {
    num: "01",
    title: "Our promise",
    text: "We promise to bring you the best for your skin. Thoughtful skincare for your skin.",
  },
  {
    num: "02",
    title: "26+ years of experience",
    text: "Our products are tested with 26+ years of dermatology experience.",
  },
  {
    num: "03",
    title: "Approved and tested",
    text: "Every product is dermatologist-approved and tested for quality and safety.",
  },
];

export const faqs = [
  {
    q: "What is Crafted for You?",
    a: "Science-led skincare designed for Indian skin. The idea is simple: understand your skin before you buy.",
  },
  {
    q: "How does the skin analysis work?",
    a: "Analyze My Skin starts with a face scan, then a few questions about your day. You get a routine matched to your skin.",
  },
  {
    q: "How do I choose products for my skin type?",
    a: "Start with the scan, or shop by concern. Every routine begins with cleanse, hydrate, and SPF, then adds what your skin actually needs.",
  },
  {
    q: "Are the products suitable for sensitive skin?",
    a: "The formulas are dermatologist developed. If your skin is reactive, use the scan so the routine can stay gentle.",
  },
  {
    q: "How soon will I see results?",
    a: "Check in at 6 weeks. That is the point where the routine should have had time to show a change.",
  },
  {
    q: "How long does delivery take?",
    a: "Delivery timing is confirmed when you place the order.",
  },
  {
    q: "What is the returns policy?",
    a: "No improvement at the 6-week check-in? Full refund.",
  },
  {
    q: "Are your products cruelty free and vegan?",
    a: "Yes. The formulas are vegan and cruelty free.",
  },
];

export const footerColumns = [
  { title: "Shop", links: ["Cleanse", "Moisturise", "Protect"] },
  { title: "Support", links: ["Privacy Policy", "Terms of Service", "Shipping & Return Policy", "FAQ"] },
];
