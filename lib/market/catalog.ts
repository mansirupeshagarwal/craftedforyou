/**
 * Products from "Decision tree with marketed products.xlsx" (draft, Dec 28).
 * Store links, prices and stock were checked on 28 Dec 2026 (Amazon: Mumbai 400001).
 */
export const CHECKED_ON = "28 Dec 2026";

export type Step = "cleanse" | "treat" | "hydrate" | "moisturise" | "sunscreen" | "eyes";

export const STEPS: { id: Step; num: number; label: string; text: string }[] = [
  { id: "cleanse", num: 1, label: "Cleanse", text: "Morning and night" },
  { id: "treat", num: 2, label: "Treat", text: "One main concern only" },
  { id: "hydrate", num: 3, label: "Hydrate", text: "If skin is dehydrated" },
  { id: "moisturise", num: 4, label: "Moisturise", text: "Matched to skin type" },
  { id: "sunscreen", num: 5, label: "Sunscreen", text: "Every morning" },
  { id: "eyes", num: 6, label: "Eyes", text: "Only if needed" },
];

export const CONCERNS = [
  { id: "breakouts", label: "Breakouts", img: "/images/concern-acne.png" },
  { id: "pigmentation", label: "Pigmentation", img: "/images/concern-pigmentation.png" },
  { id: "lines", label: "Fine lines", img: "/images/concern-ageing.png" },
  { id: "dullness", label: "Dull skin", img: "/images/concern-dullness.png" },
  { id: "eyes", label: "Dark circles", img: "/images/concern-dark-circles.png" },
  { id: "acne-marks", label: "Acne marks", img: null },
  { id: "pores", label: "Oil and pores", img: null },
  { id: "dehydration", label: "Dehydrated skin", img: null },
] as const;

export type Concern = (typeof CONCERNS)[number]["id"];

export type StoreLink = {
  url: string;
  /** Price on the day of the check. Null when the store only shows other sellers. */
  price: number | null;
  inStock: boolean;
};

export type Product = {
  id: string;
  name: string;
  size: string;
  /** Highest price seen, the rule used in the sheet. */
  maxPrice: number;
  step: Step;
  concerns: Concern[];
  when: string;
  bestFor: string;
  source: "Dermatologist pick" | "Market pick";
  amazon: StoreLink;
  blinkit: StoreLink | null;
};

const amazon = (asin: string, price: number | null): StoreLink => ({
  url: `https://www.amazon.in/dp/${asin}`,
  price,
  inStock: true,
});

const blinkit = (path: string, price: number, inStock = true): StoreLink => ({
  url: `https://blinkit.com/prn/${path}`,
  price,
  inStock,
});

const PRODUCT_LIST = [
  {
    id: "simple",
    name: "Simple Refreshing Facial Wash",
    size: "150 ml",
    maxPrice: 490,
    step: "cleanse",
    concerns: [],
    when: "Morning and night",
    bestFor: "Oily, combination or normal skin",
    source: "Dermatologist pick",
    amazon: amazon("B0CKF48RRR", 214),
    blinkit: blinkit("simple-refreshing-face-wash-150-ml/prid/544535", 333),
  },
  {
    id: "cerave",
    name: "CeraVe Hydrating Cleanser",
    size: "88 ml",
    maxPrice: 359,
    step: "cleanse",
    concerns: [],
    when: "Morning and night",
    bestFor: "Dry or sensitive skin",
    source: "Dermatologist pick",
    amazon: amazon("B0D37HZG5C", 307),
    blinkit: blinkit("cerave-hydrating-non-foaming-face-cleanser-for-normal-to-dry-skin/prid/679287", 307),
  },
  {
    id: "salicylic",
    name: "Minimalist Salicylic Acid 2%",
    size: "30 ml",
    maxPrice: 549,
    step: "treat",
    concerns: ["breakouts", "acne-marks"],
    when: "Night",
    bestFor: "Breakouts",
    source: "Dermatologist pick",
    amazon: amazon("B08GG9M863", 415),
    blinkit: blinkit("minimalist-2-salicylic-acid-face-serum-for-acne/prid/519948", 549, false),
  },
  {
    // The sheet's listing (B0CHS4Q2TD) is a 404. This is the same Canixa serum.
    id: "tyrodin",
    name: "Tyrodin Face Serum",
    size: "30 ml",
    maxPrice: 975,
    step: "treat",
    concerns: ["pigmentation", "acne-marks"],
    when: "Night",
    bestFor: "Pigmentation and acne marks, not for sensitive skin",
    source: "Dermatologist pick",
    amazon: amazon("B0C393QZMY", 436),
    blinkit: null,
  },
  {
    id: "arbutin",
    name: "Minimalist Alpha Arbutin 2%",
    size: "30 ml",
    maxPrice: 549,
    step: "treat",
    concerns: ["pigmentation", "acne-marks"],
    when: "Night",
    bestFor: "Pigmentation and acne marks on sensitive skin",
    source: "Dermatologist pick",
    amazon: amazon("B08GGDRRQ8", 480),
    blinkit: blinkit("minimalist-alpha-arbutin-face-serum-with-hyaluronic-acid-2/prid/519950", 549),
  },
  {
    id: "tranexamic",
    name: "Minimalist Tranexamic 3%",
    size: "30 ml",
    maxPrice: 649,
    step: "treat",
    concerns: ["pigmentation"],
    when: "Night",
    bestFor: "Backup for Tyrodin, not for sensitive skin",
    source: "Market pick",
    amazon: amazon("B08XC5LQ7B", 617),
    blinkit: blinkit("minimalist-tranexamic-03-face-serum/prid/663872", 649),
  },
  {
    id: "retinol",
    name: "Re'equil Retinol 0.1% Night Cream",
    size: "32 g",
    maxPrice: 473,
    step: "treat",
    concerns: ["lines"],
    when: "Night",
    bestFor: "Fine lines, age 25 and over",
    source: "Market pick",
    amazon: amazon("B0GT3Y1BRQ", 473),
    blinkit: blinkit("reequil-0.1-retinol-night-cream/prid/772335", 472),
  },
  {
    id: "peptides",
    name: "Minimalist Multi-Peptides 10%",
    size: "30 ml",
    maxPrice: 699,
    step: "treat",
    concerns: ["lines"],
    when: "Night",
    bestFor: "Fine lines, under 25",
    source: "Dermatologist pick",
    amazon: amazon("B08MVD6T8V", 599),
    blinkit: null,
  },
  {
    id: "niacinamide",
    name: "Minimalist Niacinamide 10%",
    size: "30 ml",
    maxPrice: 599,
    step: "treat",
    concerns: ["pores", "acne-marks"],
    when: "Night for oil and pores, morning for acne marks",
    bestFor: "Oil and pores, or keeping acne marks away",
    source: "Dermatologist pick",
    amazon: amazon("B08F9MF314", 445),
    blinkit: blinkit("minimalist-niacinamide-10-face-serum/prid/500356", 599),
  },
  {
    id: "vitamin-c",
    name: "Minimalist Vitamin C 10%",
    size: "30 ml",
    maxPrice: 699,
    step: "treat",
    concerns: ["dullness", "pigmentation"],
    when: "Morning",
    bestFor: "Dull skin and mild uneven tone",
    source: "Market pick",
    amazon: amazon("B08MVBF4P8", 585),
    blinkit: blinkit("minimalist-10percent-vitamin-c-brightening-face-serum/prid/519986", 699),
  },
  {
    id: "hyaluronic",
    name: "Minimalist Hyaluronic + PGA 2%",
    size: "30 ml",
    maxPrice: 599,
    step: "hydrate",
    concerns: ["dehydration"],
    when: "Morning and night",
    bestFor: "Dehydrated skin",
    source: "Dermatologist pick",
    amazon: amazon("B08FB972DT", 551),
    blinkit: blinkit("minimalist-hyaluronic-acid-2-face-serum/prid/519985", 599),
  },
  {
    id: "hydraveil",
    name: "FormulaRx Hydraveil Gel",
    size: "50 g",
    maxPrice: 699,
    step: "moisturise",
    concerns: [],
    when: "Morning and night",
    bestFor: "Oily, combination or normal skin",
    source: "Dermatologist pick",
    amazon: amazon("B0BRSXK7S6", 594),
    blinkit: blinkit("the-formularx-hydra-veil-gel-moisturizer---malazia/prid/508155", 699, false),
  },
  {
    // The sheet's 80 g listing (B09BBBY8SN) is unavailable. This is the 100 g tube.
    id: "cetaphil",
    name: "Cetaphil Moisturising Cream",
    size: "100 g",
    maxPrice: 656,
    step: "moisturise",
    concerns: [],
    when: "Mainly at night",
    bestFor: "Dry skin",
    source: "Dermatologist pick",
    amazon: amazon("B01HMLB0LW", 656),
    blinkit: null,
  },
  {
    // The sheet's listing (B0H1R25712) is unavailable. This one is sold through other Amazon sellers.
    id: "deconstruct",
    name: "Deconstruct Gel Sunscreen SPF 50",
    size: "50 g",
    maxPrice: 380,
    step: "sunscreen",
    concerns: [],
    when: "Every morning",
    bestFor: "Oily or combination skin",
    source: "Market pick",
    amazon: amazon("B0B45RB1RV", null),
    blinkit: blinkit("deconstruct-lightweight-sunscreen-gel-spf-50-pa-50-g/prid/555320", 380),
  },
  {
    id: "spf60",
    name: "Minimalist SPF 60 Sunscreen",
    size: "50 g",
    maxPrice: 599,
    step: "sunscreen",
    concerns: [],
    when: "Every morning",
    bestFor: "Dry, normal or sensitive skin",
    source: "Market pick",
    amazon: amazon("B09FPVWTGC", 445),
    blinkit: blinkit("minimalist-sunscreen-spf-60-pa/prid/617283", 599),
  },
  {
    id: "barrier-plus",
    name: "FormulaRx Barrier Plus",
    size: "50 g",
    maxPrice: 699,
    step: "eyes",
    concerns: ["eyes"],
    when: "Morning",
    bestFor: "Puffy or dry eyes",
    source: "Dermatologist pick",
    amazon: amazon("B0BRSTX8MH", 594),
    blinkit: null,
  },
  {
    id: "eye-cream",
    name: "Minimalist Vitamin K + Retinal Eye Cream",
    size: "14 g",
    maxPrice: 499,
    step: "eyes",
    concerns: ["eyes"],
    when: "Night",
    bestFor: "Dark circles or eye lines, age 25 and over",
    source: "Dermatologist pick",
    amazon: amazon("B0CHYR58VF", 410),
    blinkit: blinkit("minimalist-vitamin-k-retinal-01-under-eye-cream/prid/543357", 499),
  },
] as const satisfies readonly Product[];

export type ProductId = (typeof PRODUCT_LIST)[number]["id"];

export const PRODUCTS: readonly (Product & { id: ProductId })[] = PRODUCT_LIST;

export const getProduct = (id: string) => PRODUCTS.find((p) => p.id === id);

export const productImage = (id: string) => `/products/market/${id}.jpg`;

/** Actives that need the safety questions first. */
export const needsSafetyCheck = (p: Product) => p.step === "treat" || p.id === "eye-cream";

export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/**
 * Amazon link that puts several products in the shopper's cart after they sign in.
 * Listings without a price have no main seller, so Amazon can't add them this way.
 */
export function amazonCart(products: readonly Product[], qty: Record<string, number> = {}) {
  const items = products.filter((p) => p.amazon.inStock && p.amazon.price !== null);
  const query = items
    .map((p, i) => `ASIN.${i + 1}=${p.amazon.url.split("/dp/")[1]}&Quantity.${i + 1}=${qty[p.id] || 1}`)
    .join("&");
  return {
    url: `https://www.amazon.in/gp/aws/cart/add.html?${query}`,
    items,
    left: products.filter((p) => !items.includes(p)),
    total: items.reduce((sum, p) => sum + (p.amazon.price ?? 0) * (qty[p.id] || 1), 0),
  };
}

export const DERMAT_WHATSAPP =
  "https://wa.me/918369901707?text=" +
  encodeURIComponent("Hi, I want to book a ₹299 call with a dermatologist about my skin scan.");

/** One line for the routine table. When to use it is shown separately. */
export const HOW_TO: Record<ProductId, string> = {
  simple: "Massage onto wet skin, then rinse.",
  cerave: "Massage onto damp skin, then rinse.",
  salicylic: "2 to 3 drops on dry skin. Every other night for the first 2 weeks.",
  tyrodin: "Thin layer on dry skin. Every other night for the first 2 weeks.",
  arbutin: "2 to 3 drops on dry skin. Every other night for the first 2 weeks.",
  tranexamic: "2 to 3 drops on dry skin. Every other night for the first 2 weeks.",
  retinol: "Pea-sized amount on dry skin. Start with 2 nights a week.",
  peptides: "2 to 3 drops, pressed into the skin.",
  niacinamide: "2 to 3 drops, spread over the face.",
  "vitamin-c": "2 to 3 drops on dry skin.",
  hyaluronic: "2 to 3 drops on slightly damp skin.",
  hydraveil: "Thin layer over face and neck.",
  cetaphil: "Smooth over face and neck.",
  deconstruct: "Two finger-lengths for face and neck.",
  spf60: "Two finger-lengths for face and neck.",
  "barrier-plus": "Tap a small amount under each eye.",
  "eye-cream": "Tap a tiny amount under each eye. Keep it out of your eyes.",
};
