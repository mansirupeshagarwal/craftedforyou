export const navLinks = [
  { label: "Shop skincare", href: "/shop" },
  { label: "Shop by skin concern", href: "/#concerns" },
  { label: "Skin 101", href: "/#fundamentals" },
  { label: "Dermatologist", href: "/dermatologist" },
  { label: "Contact us", href: "#footer" },
];

export const heroSteps = [
  { title: "Scan", text: "Know your skin." },
  { title: "Personalise", text: "Get your routine." },
  { title: "Track", text: "See real progress." },
];

export const howSteps = [
  { num: "01", title: "Scan your skin", text: "One selfie, your phone number and a few quick questions." },
  { num: "02", title: "Get your routine", text: "Personalised steps for your skin, morning and night. Nothing extra." },
  { num: "03", title: "Check in at 6 weeks", text: "A phone check-in to see how your skin is doing." },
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
  { label: "Acne", href: "/shop?concern=breakouts", img: "/images/concern-acne.png" },
  { label: "Pigmentation", href: "/shop?concern=pigmentation", img: "/images/concern-pigmentation.png" },
  { label: "Ageing", href: "/shop?concern=lines", img: "/images/concern-ageing.png" },
  { label: "Dullness", href: "/shop?concern=dullness", img: "/images/concern-dullness.png" },
  { label: "Dark Circles", href: "/shop?concern=eyes", img: "/images/concern-dark-circles.png" },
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
    a: "Take one selfie, add your phone number and answer a few quick questions. You get a full routine matched to your scores.",
  },
  {
    q: "How do I choose products for my skin type?",
    a: "Start with the scan, or shop by concern. Every routine begins with cleanse, hydrate, and SPF, then adds what your skin actually needs.",
  },
  {
    q: "Are the products suitable for sensitive skin?",
    a: "Some are not. Use the scan and tell us your skin is sensitive, so the routine leaves those out or asks you to check with a dermatologist.",
  },
  {
    q: "How soon will I see results?",
    a: "Check in at 6 weeks. That is the point where the routine should have had time to show a change.",
  },
  {
    q: "How long does delivery take?",
    a: "You order on Amazon or Blinkit. The store shows the delivery time at checkout.",
  },
  {
    q: "What is the returns policy?",
    a: "Returns and refunds follow the rules of the store you buy from, Amazon or Blinkit.",
  },
  {
    q: "Are your products cruelty free and vegan?",
    a: "It depends on the brand. Check the product page on Amazon or Blinkit before you buy.",
  },
];

export const footerColumns = [
  { title: "Shop", links: ["Cleanse", "Moisturise", "Protect"] },
  { title: "Support", links: ["Privacy Policy", "Terms of Service", "Shipping & Return Policy", "FAQ"] },
];
