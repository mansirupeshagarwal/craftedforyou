import { PRODUCTS, type Product, type ProductId } from "@/lib/market/catalog";

export type CollectionGroup = "concern" | "fundamentals" | "all";

export type CollectionDef = {
  handle: string;
  group: CollectionGroup;
  title: string;
  tabLabel: string;
  description: string;
  filter: (p: Product) => boolean;
};

export const CONCERN_TABS = [
  { handle: "acne-blemishes", label: "Acne" },
  { handle: "pigmentation", label: "Pigmentation" },
  { handle: "ageing", label: "Ageing" },
  { handle: "dullness", label: "Dullness" },
  { handle: "sensitivity", label: "Dark Circles" },
] as const;

export const FUNDAMENTAL_TABS = [
  { handle: "cleansing", label: "Cleanse" },
  { handle: "hydration", label: "Hydrate" },
  { handle: "sun-protection", label: "SPF" },
] as const;

export const COLLECTIONS: Record<string, CollectionDef> = {
  "all-products": {
    handle: "all-products",
    group: "all",
    title: "All Products",
    tabLabel: "All",
    description: "",
    filter: () => true,
  },
  "acne-blemishes": {
    handle: "acne-blemishes",
    group: "concern",
    title: "Shop by concern",
    tabLabel: "Acne",
    description: "Target breakouts, excess oil, and clogged pores for clearer skin.",
    filter: (p) => p.concerns.includes("breakouts") || p.concerns.includes("acne-marks") || p.concerns.includes("pores"),
  },
  pigmentation: {
    handle: "pigmentation",
    group: "concern",
    title: "Shop by concern",
    tabLabel: "Pigmentation",
    description: "Reduce the appearance of dark spots and uneven skin tone.",
    filter: (p) => p.concerns.includes("pigmentation") || p.concerns.includes("acne-marks"),
  },
  ageing: {
    handle: "ageing",
    group: "concern",
    title: "Shop by concern",
    tabLabel: "Ageing",
    description: "Target visible signs of aging for firmer, smoother, youthful-looking skin.",
    filter: (p) => p.concerns.includes("lines"),
  },
  dullness: {
    handle: "dullness",
    group: "concern",
    title: "Shop by concern",
    tabLabel: "Dullness",
    description: "Restore radiance and hydration for a brighter, healthier-looking glow.",
    filter: (p) => p.concerns.includes("dullness") || p.concerns.includes("dehydration"),
  },
  sensitivity: {
    handle: "sensitivity",
    group: "concern",
    title: "Shop by concern",
    tabLabel: "Dark Circles",
    description: "Reduce the appearance of dark circles and revive tired-looking eyes.",
    filter: (p) => p.concerns.includes("eyes"),
  },
  cleansing: {
    handle: "cleansing",
    group: "fundamentals",
    title: "Skincare fundamentals",
    tabLabel: "Cleanse",
    description: "Gentle daily cleansers that clear oil, sunscreen and pollution without stripping skin.",
    filter: (p) => p.step === "cleanse",
  },
  hydration: {
    handle: "hydration",
    group: "fundamentals",
    title: "Skincare fundamentals",
    tabLabel: "Hydrate",
    description: "Serums and creams that replenish moisture and support the skin barrier.",
    filter: (p) => p.step === "hydrate" || p.step === "moisturise",
  },
  "sun-protection": {
    handle: "sun-protection",
    group: "fundamentals",
    title: "Skincare fundamentals",
    tabLabel: "SPF",
    description: "Daily broad-spectrum sun protection for every skin type.",
    filter: (p) => p.step === "sunscreen",
  },
};

export function getCollectionProducts(handle: string) {
  const def = COLLECTIONS[handle];
  if (!def) return null;
  return { def, products: PRODUCTS.filter(def.filter) };
}

export type ProductCopy = {
  hook: string;
  helpsWith: string[];
  heroIngredients: { name: string; text: string }[];
  description: string;
  howToUse: string[];
};

export const PRODUCT_COPY: Record<ProductId, ProductCopy> = {
  simple: {
    hook: "Clean skin without the tight, stripped feel.",
    helpsWith: ["Clears excess oil", "Soap-free", "Daily gentle wash"],
    heroIngredients: [
      { name: "Pro-Vitamin B5", text: "softens and supports the skin barrier while cleansing" },
      { name: "Vitamin E", text: "helps keep skin comfortable after rinsing" },
    ],
    description: "A straightforward, fragrance-free gel wash picked for oily, combination and normal skin. Removes daily oil and grime without leaving skin dry.",
    howToUse: ["Wet your face with lukewarm water.", "Massage a small amount gently for 30 seconds.", "Rinse well and pat dry. Use morning and night."],
  },
  cerave: {
    hook: "Cleanses without disturbing a dry or reactive barrier.",
    helpsWith: ["Non-foaming", "Barrier support", "Dry & sensitive skin"],
    heroIngredients: [
      { name: "Essential Ceramides", text: "help restore and maintain the skin's natural barrier" },
      { name: "Hyaluronic Acid", text: "holds onto surface moisture while you wash" },
    ],
    description: "A lotion-like, non-foaming cleanser chosen for dry or sensitive skin, and as the gentle default while you wait for a dermatologist call.",
    howToUse: ["Massage onto damp skin in gentle circular motions.", "Rinse thoroughly with lukewarm water.", "Use morning and night."],
  },
  salicylic: {
    hook: "Unclogs pores and calms active breakouts.",
    helpsWith: ["Clears breakouts", "Unclogs pores", "Reduces blackheads"],
    heroIngredients: [
      { name: "2% Salicylic Acid (BHA)", text: "oil-soluble exfoliant that gets inside clogged pores" },
      { name: "Epigallocatechin Gallatyl Glucoside", text: "helps soothe visible redness around breakouts" },
    ],
    description: "Our first-line night serum when breakouts are active (score under 70). Clears congestion so pimples settle before you target leftover marks.",
    howToUse: ["At night, apply 2–3 drops to clean, dry skin.", "Start every other night for the first 2 weeks.", "Follow with moisturiser, and wear sunscreen every morning."],
  },
  tyrodin: {
    hook: "Targeted night serum for stubborn dark spots and marks.",
    helpsWith: ["Fades pigmentation", "Post-acne marks", "Evens skin tone"],
    heroIngredients: [
      { name: "Tranexamic Acid", text: "targets uneven pigment and stubborn dark patches" },
      { name: "Kojic & Alpha Arbutin blend", text: "supports a more even-looking skin tone" },
    ],
    description: "A dermatologist-picked night serum for pigmentation and post-acne marks on non-sensitive skin.",
    howToUse: ["Apply at night after cleansing, every other night for the first 2 weeks.", "Never layer two mark serums together.", "Wear broad-spectrum sunscreen every morning."],
  },
  arbutin: {
    hook: "Gentle tone-evening serum for sensitive skin.",
    helpsWith: ["Fades dark spots", "Gentle on sensitive skin", "Hydrating base"],
    heroIngredients: [
      { name: "2% Alpha Arbutin", text: "fades uneven pigment with low irritation risk" },
      { name: "Hyaluronic Acid", text: "buffers the formula so sensitive skin stays comfortable" },
    ],
    description: "Our dermatologist pick for pigmentation and acne marks when your skin is sensitive or reactive.",
    howToUse: ["Apply 2–3 drops at night after cleansing.", "Use every other night for the first 2 weeks.", "Follow with moisturiser and daily morning sunscreen."],
  },
  tranexamic: {
    hook: "Backup night serum for stubborn pigmentation.",
    helpsWith: ["Dark spots", "Uneven tone", "Post-inflammatory marks"],
    heroIngredients: [
      { name: "3% Tranexamic Acid", text: "helps reduce visible discolouration" },
      { name: "1% HPA & Mandelic Acid", text: "gently resurfaces dull surface cells" },
    ],
    description: "A market-picked alternative to Tyrodin for non-sensitive skin dealing with uneven tone or dark spots.",
    howToUse: ["Apply 2–3 drops at night on clean, dry skin.", "Start every other night for the first 2 weeks.", "Always pair with morning SPF."],
  },
  retinol: {
    hook: "Gentle starter retinol for smoother-looking lines.",
    helpsWith: ["Smooths fine lines", "Night renewal", "Age 25+"],
    heroIngredients: [
      { name: "0.1% Retinol", text: "low-strength retinoid to support smoother texture and lines" },
    ],
    description: "A beginner-friendly 0.1% retinol night cream chosen for fine lines in ages 25 and over.",
    howToUse: ["Use a pea-sized amount at night after cleansing.", "Start 2–3 nights a week and build up slowly.", "Avoid during pregnancy or breastfeeding, and wear SPF every morning."],
  },
  peptides: {
    hook: "Barrier-friendly peptide serum for early lines.",
    helpsWith: ["Supports firmness", "Early fine lines", "Gentle under 25"],
    heroIngredients: [
      { name: "10% Multi-Peptide Complex", text: "supports bounce and smoother-looking skin without retinoids" },
    ],
    description: "A dermatologist-picked night serum for fine lines under age 25, when retinoids are not needed.",
    howToUse: ["Apply 2–3 drops at night after cleansing.", "Follow with your regular moisturiser."],
  },
  niacinamide: {
    hook: "Balances oil, refines pores, and keeps marks from returning.",
    helpsWith: ["Controls oil", "Refines pores", "Maintenance for marks"],
    heroIngredients: [
      { name: "10% Niacinamide", text: "helps regulate excess sebum and visibly tighten pores" },
      { name: "Zinc", text: "supports calmer, less shiny skin" },
    ],
    description: "Used at night for oil and pores, or in the morning to help keep faded acne marks away.",
    howToUse: ["Apply 2–3 drops after cleansing.", "Use at night for oil and pores, or in the morning for mark maintenance.", "Follow with moisturiser (and SPF in the morning)."],
  },
  "vitamin-c": {
    hook: "Morning brightness for dull, mildly uneven skin.",
    helpsWith: ["Boosts glow", "Mild uneven tone", "Morning antioxidant"],
    heroIngredients: [
      { name: "10% Ethyl Ascorbic Acid", text: "stable form of Vitamin C for brighter-looking skin" },
    ],
    description: "A morning serum chosen when skin looks dull or mildly uneven without heavy pigmentation.",
    howToUse: ["Apply 2–3 drops in the morning after cleansing.", "Follow with moisturiser and broad-spectrum sunscreen."],
  },
  hyaluronic: {
    hook: "Lightweight hydration when skin feels tight or dehydrated.",
    helpsWith: ["Deep hydration", "Plumps dry lines", "Layers easily"],
    heroIngredients: [
      { name: "2% Hyaluronic Acid", text: "draws water into the upper layers of skin" },
      { name: "Polyglutamic Acid (PGA)", text: "helps lock in surface hydration" },
    ],
    description: "Added morning and night whenever your scan hydration score is under 70.",
    howToUse: ["Apply 2–3 drops to slightly damp skin after cleansing.", "Seal in immediately with moisturiser. Use morning and night."],
  },
  hydraveil: {
    hook: "Featherlight gel moisturiser for oily, combo and normal skin.",
    helpsWith: ["Non-greasy gel", "Barrier support", "Oily & combo skin"],
    heroIngredients: [
      { name: "Ceramides & Humectants", text: "hydrate without heavy oils or shine" },
    ],
    description: "A dermatologist-picked gel moisturiser that hydrates oily, combination and normal skin without feeling heavy.",
    howToUse: ["Apply an even layer to face and neck after serums.", "Use morning and night."],
  },
  cetaphil: {
    hook: "Rich, soothing cream for dry skin.",
    helpsWith: ["Long-lasting moisture", "Dry skin", "Fragrance-free"],
    heroIngredients: [
      { name: "Niacinamide & Panthenol", text: "help calm and reinforce a dry skin barrier" },
      { name: "Sweet Almond Oil & Glycerin", text: "seal in moisture overnight" },
    ],
    description: "A dermatologist-picked cream for dry skin, especially helpful as a richer night layer.",
    howToUse: ["Apply generously to face and neck after cleansing or serums.", "Use mainly at night, or morning and night if skin feels very dry."],
  },
  deconstruct: {
    hook: "Lightweight SPF 50 gel that wears well on oily skin.",
    helpsWith: ["SPF 50 PA+++", "Lightweight gel", "No greasy finish"],
    heroIngredients: [
      { name: "Broad-Spectrum UV Filters", text: "protect against daily UVA and UVB exposure" },
    ],
    description: "Chosen for oily and combination skin that is not sensitive, so daily sunscreen feels effortless.",
    howToUse: ["Apply two finger-lengths to face and neck every morning as your last step.", "Reapply every 2–3 hours when outdoors."],
  },
  spf60: {
    hook: "High-protection daily sunscreen for dry, normal and sensitive skin.",
    helpsWith: ["SPF 60 PA++++", "Gentle on sensitive skin", "Daily UV defence"],
    heroIngredients: [
      { name: "Broad-Spectrum UV Filters", text: "high UVA/UVB protection for daily wear" },
      { name: "Silymarin", text: "antioxidant support against sun stress" },
    ],
    description: "Our gentle daily sunscreen for dry, normal and sensitive skin, and the default while awaiting a dermatologist call.",
    howToUse: ["Apply generously to face and neck every morning.", "Reapply every 2–3 hours when outdoors."],
  },
  "barrier-plus": {
    hook: "Cushioning care for puffy or dry under-eyes.",
    helpsWith: ["Soothes dry eyes", "Barrier repair", "Morning eye care"],
    heroIngredients: [
      { name: "Ceramides & Peptides", text: "comfort thin, dry under-eye skin" },
    ],
    description: "A dermatologist-picked barrier cream used in the morning when under-eyes feel puffy or dry.",
    howToUse: ["Dab a rice-grain amount gently around the orbital bone in the morning.", "Avoid getting product directly into the eyes."],
  },
  "eye-cream": {
    hook: "Targeted night cream for dark circles and eye lines (25+).",
    helpsWith: ["Dark circles", "Under-eye lines", "Age 25+"],
    heroIngredients: [
      { name: "Vitamin K", text: "targets the look of under-eye discolouration" },
      { name: "0.1% Retinal", text: "supports smoother under-eye texture overnight" },
    ],
    description: "A dermatologist-picked night eye cream for dark circles or eye lines in ages 25 and over.",
    howToUse: ["At night, tap a tiny amount gently under the eyes.", "Use sunscreen around the eye area every morning. Not for under 25 or pregnancy."],
  },
};

export const CARD_WHY: Record<ProductId, string> = {
  simple: "For oily, combination or normal skin. Washes off excess oil without stripping.",
  cerave: "For dry or sensitive skin. Non-foaming wash that protects your skin barrier.",
  salicylic: "For active breakouts and clogged pores. Clears pimples first before targeting marks.",
  tyrodin: "For stubborn dark spots and post-acne marks on non-sensitive skin.",
  arbutin: "For dark spots and post-acne marks on sensitive skin. Fades pigment gently.",
  tranexamic: "For stubborn dark spots and uneven tone on non-sensitive skin.",
  retinol: "For fine lines if you are 25 or older. Low-strength night cream to smooth creases.",
  peptides: "For fine lines if you are under 25. Gentle peptide serum instead of retinol.",
  niacinamide: "For oily skin and visible pores, or keeping post-acne marks from returning.",
  "vitamin-c": "For dull skin and mildly uneven tone. Morning brightness boost.",
  hyaluronic: "For dehydrated skin. Holds water in the skin before moisturiser.",
  hydraveil: "For oily, combination or normal skin. Light gel that hydrates without heaviness.",
  cetaphil: "For dry skin. Rich cream that locks in moisture, mainly at night.",
  deconstruct: "For oily or combination skin. Lightweight SPF 50 gel without grease.",
  spf60: "For dry, normal or sensitive skin. Daily broad-spectrum SPF 60 protection.",
  "barrier-plus": "For puffy or dry under-eyes. Soothes delicate skin in the morning.",
  "eye-cream": "For dark circles or eye lines if you are 25+. Retinal cream for night use.",
};

export function priceRs(n: number) {
  return `Rs. ${n.toLocaleString("en-IN")}.00`;
}
