import type { ConcernId } from "./concerns";

export const SHOP_URL = process.env.NEXT_PUBLIC_SHOP_URL ?? "https://craftedforyou.shop";

export type Product = { handle: string; title: string; price: number };

export type Recommendation = {
  label: string;
  /** One line shown under the concern name. */
  summary: string;
  collection: string;
  products: Product[];
};

/** Products mirror each concern's collection on the live shop. */
export const recommendations: Record<ConcernId, Recommendation> = {
  acne: {
    label: "Acne",
    summary: "Breakouts and excess oil are the biggest thing to work on. This routine targets clogged pores and calms active spots.",
    collection: "acne-blemishes",
    products: [
      { handle: "breakout-calming-bha-serum", title: "Breakout-Calming BHA Serum", price: 299 },
      { handle: "clear-pore-daily-face-wash-minamilist", title: "Clear Pore Daily Face Wash", price: 299 },
      { handle: "spot-clear-corrector", title: "Spot Clear Corrector", price: 299 },
      { handle: "mark-fade-post-acne-serum", title: "Mark Fade Post-Acne Serum", price: 399 },
    ],
  },
  pigmentation: {
    label: "Pigmentation",
    summary: "Uneven tone and dark marks are the biggest thing to work on. This routine fades marks and evens out your skin.",
    collection: "pigmentation",
    products: [
      { handle: "antioxidant-brightening-serum", title: "Antioxidant Brightening Serum", price: 499 },
      { handle: "pigment-correction-emulsion-nights-1-5", title: "Pigment Correction Emulsion · Nights 1–5", price: 499 },
      { handle: "pigment-correction-resurfacer-nights-6-7", title: "Pigment Correction Resurfacer · Nights 6–7", price: 300 },
      { handle: "mark-fade-post-acne-serum", title: "Mark Fade Post-Acne Serum", price: 399 },
    ],
  },
  ageing: {
    label: "Ageing",
    summary: "Fine lines and loss of firmness are the biggest thing to work on. This routine smooths lines and supports bounce.",
    collection: "ageing",
    products: [
      { handle: "night-renewal-retinol-cream", title: "Night Renewal Retinol Cream", price: 399 },
      { handle: "firm-bounce-peptide-cream", title: "Firm & Bounce Peptide Cream", price: 299 },
      { handle: "fine-line-smoothing-eye-cream", title: "Fine-Line Smoothing Eye Cream", price: 499 },
      { handle: "antioxidant-brightening-serum", title: "Antioxidant Brightening Serum", price: 499 },
    ],
  },
  dullness: {
    label: "Dullness",
    summary: "Uneven texture and low moisture are the biggest thing to work on. This routine brings back glow and hydration.",
    collection: "dullness",
    products: [
      { handle: "super-hydrating-serum-2-ectoin", title: "Super Hydrating Serum (2% Ectoin)", price: 649 },
      { handle: "deep-hydration-plumping-serum", title: "Deep Hydration Plumping Serum", price: 349 },
      { handle: "antioxidant-brightening-serum", title: "Antioxidant Brightening Serum", price: 499 },
      { handle: "pigment-correction-resurfacer-nights-6-7", title: "Pigment Correction Resurfacer · Nights 6–7", price: 300 },
    ],
  },
  "dark-circles": {
    label: "Dark Circles",
    summary: "The under-eye area is the biggest thing to work on. This routine brightens and refreshes tired-looking eyes.",
    collection: "sensitivity",
    products: [
      { handle: "rested-eyes-am", title: "Rested Eyes AM", price: 299 },
      { handle: "dark-circle-correcting-eye-cream-pm", title: "Dark Circle Correcting Eye Cream: PM", price: 399 },
    ],
  },
};

export const productUrl = (handle: string) => `${SHOP_URL}/products/${handle}`;
export const collectionUrl = (handle: string) => `${SHOP_URL}/collections/${handle}`;
