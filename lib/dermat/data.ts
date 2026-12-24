export type CaseId = "A1" | "A2" | "A3" | "P1" | "P2" | "P3" | "M1" | "M2" | "M3";

export type Score = {
  key: string;
  label: string;
  score: number;
  severity: string;
  note: string;
};

export type UseNow = {
  id: string;
  label: string;
  status?: string;
  purpose?: string;
  whenUsed?: "morning" | "night" | "both";
  /** 1 to 5, where 5 is best. */
  rating?: number;
  ratingReason?: string;
  ratedBy?: "Claude" | "Doctor";
  recommendReplace?: boolean;
  name: string;
  detail?: string;
  image?: string;
};

export type ProductId =
  | "simple-wash"
  | "hydraveil"
  | "uv-doux"
  | "light-fluid"
  | "salicylic"
  | "tyrodin"
  | "barrier-plus"
  | "kojivit";

export type Product = {
  id: ProductId;
  name: string;
  brand: string;
  asin: string;
  image: string;
};

export type RoutineItem = {
  productId: ProductId;
  reason: string;
  selected: boolean;
  optional?: boolean;
};

export type Medicine = {
  id: string;
  name: string;
  strength: string;
  directions: string;
  route: "Application" | "Oral";
  needsDose?: boolean;
  doseHint?: string;
  doseDefault: string;
  frequencyDefault: string;
  daysDefault: string;
};

export type Patient = {
  id: string;
  name: string;
  shortName: string;
  sex: "Female" | "Male";
  ageBand: string;
  skinType: string;
  phone: string;
  phoneDigits: string;
  scanned: string;
  callLabel: string | null;
  callSort: number;
  homeLine: string;
  lowest: { label: string; score: number }[];
  prompts: string[];
  firstSort: string;
  caseId: CaseId;
  caseLabel: string;
  usesNow: UseNow[];
  usesNote: string;
  morning: RoutineItem[];
  night: RoutineItem[];
  notes: string[];
  hautIntro: string;
  scores: Score[];
  /** False when there are no Haut overlay photos for these scores. */
  hautImages?: boolean;
  noConcern: string;
  photo: string;
  scans?: { label: string; photo: string }[];
};

export const CASES: { id: CaseId; label: string; firstNote: string; firstChoice?: string }[] = [
  { id: "A1", label: "Mild acne", firstNote: "Usually no prescription needed to start.", firstChoice: "adapalene" },
  { id: "A2", label: "Moderate acne", firstNote: "Guide’s first choice: adapalene + benzoyl peroxide gel.", firstChoice: "adapalene-bpo" },
  { id: "A3", label: "Doctor-led acne", firstNote: "Adapalene + benzoyl peroxide gel at night, with an oral antibiotic if needed.", firstChoice: "adapalene-bpo" },
  { id: "P1", label: "Mild pigmentation", firstNote: "Usually no prescription needed to start.", firstChoice: "azelaic" },
  { id: "P2", label: "Moderate pigmentation", firstNote: "Azelaic acid 20% cream, or triple cream if melasma is confirmed.", firstChoice: "azelaic" },
  { id: "P3", label: "Doctor-led pigmentation", firstNote: "Triple combination cream for about 8 weeks, then step down.", firstChoice: "triple" },
  { id: "M1", label: "Mild acne marks", firstNote: "Optional: adapalene 0.1% gel, or azelaic acid 20% cream.", firstChoice: "adapalene" },
  { id: "M2", label: "Moderate acne marks", firstNote: "Adapalene + benzoyl peroxide gel at night.", firstChoice: "adapalene-bpo" },
  { id: "M3", label: "Doctor-led acne marks", firstNote: "Adapalene + benzoyl peroxide gel. The 0.3% gel is the option for indented scars.", firstChoice: "adapalene-bpo" },
];

export const MEDICINES: Medicine[] = [
  { id: "adapalene", name: "Adapalene gel", strength: "0.1%", directions: "Pea-sized amount at night. Alternate nights for the first 2 weeks.", route: "Application", doseDefault: "Pea-sized amount", frequencyDefault: "At night", daysDefault: "56" },
  { id: "bpo", name: "Benzoyl peroxide gel", strength: "2.5%", directions: "Once daily, usually evening.", route: "Application", doseDefault: "Thin layer", frequencyDefault: "Once daily, evening", daysDefault: "56" },
  { id: "adapalene-bpo", name: "Adapalene + benzoyl peroxide gel", strength: "0.1% + 2.5%", directions: "Thin layer at night.", route: "Application", doseDefault: "Thin layer", frequencyDefault: "At night", daysDefault: "56" },
  { id: "adapalene-bpo-03", name: "Adapalene + benzoyl peroxide gel", strength: "0.3% + 2.5%", directions: "Thin layer at night. More irritating than 0.1%.", route: "Application", doseDefault: "Thin layer", frequencyDefault: "At night", daysDefault: "56" },
  { id: "adapalene-clinda", name: "Adapalene + clindamycin gel", strength: "0.1% + 1%", directions: "At night, short course. Pair with benzoyl peroxide.", route: "Application", doseDefault: "Thin layer", frequencyDefault: "At night", daysDefault: "14" },
  { id: "azelaic", name: "Azelaic acid cream", strength: "20%", directions: "Once daily for week 1, then twice daily.", route: "Application", doseDefault: "Thin layer", frequencyDefault: "Once daily, then twice daily", daysDefault: "56" },
  { id: "triple", name: "Triple combination cream", strength: "4% + 0.05% + 0.01%", directions: "At night on the patches, about 8 weeks, then step down.", route: "Application", doseDefault: "Thin layer on the patches", frequencyDefault: "At night", daysDefault: "56" },
  { id: "doxy", name: "Doxycycline", strength: "50–200 mg/day", directions: "Once daily, up to 12 weeks, always with a gel.", route: "Oral", needsDose: true, doseHint: "Exact daily dose, e.g. 100 mg", doseDefault: "", frequencyDefault: "Once daily", daysDefault: "84" },
  { id: "azithro", name: "Azithromycin", strength: "500 mg", directions: "3 times a week, up to 12 weeks, with a gel.", route: "Oral", doseDefault: "500 mg", frequencyDefault: "3 times a week", daysDefault: "84" },
  { id: "isotretinoin", name: "Isotretinoin", strength: "10 mg or 20 mg capsules", directions: "With food. Dermatologist only.", route: "Oral", needsDose: true, doseHint: "Exact daily dose, e.g. 20 mg", doseDefault: "", frequencyDefault: "Once daily with food", daysDefault: "" },
  { id: "spiro", name: "Spironolactone", strength: "50–100 mg/day", directions: "Once daily. Women only.", route: "Oral", needsDose: true, doseHint: "Exact daily dose, e.g. 50 mg", doseDefault: "", frequencyDefault: "Once daily", daysDefault: "" },
  { id: "txa", name: "Tranexamic acid", strength: "250 mg", directions: "Twice daily, minimum 3 months.", route: "Oral", doseDefault: "250 mg", frequencyDefault: "Twice daily", daysDefault: "90" },
];

export const CASE_MEDICINES: Record<CaseId, string[]> = {
  A1: ["adapalene", "bpo", "azelaic"],
  A2: ["adapalene-bpo", "adapalene-clinda", "azelaic", "doxy"],
  A3: ["adapalene-bpo", "doxy", "azithro", "isotretinoin", "spiro"],
  P1: ["azelaic"],
  P2: ["azelaic", "triple"],
  P3: ["triple", "azelaic", "txa"],
  M1: ["adapalene", "azelaic"],
  M2: ["adapalene-bpo", "azelaic"],
  M3: ["adapalene-bpo", "adapalene-bpo-03", "doxy", "azithro", "isotretinoin"],
};

export const PRODUCTS: Record<ProductId, Product> = {
  "simple-wash": { id: "simple-wash", name: "Refreshing Facial Wash", brand: "Simple", asin: "B000LQUA6M", image: "/dermat/products/simple-wash.jpg" },
  hydraveil: { id: "hydraveil", name: "Hydraveil Gel Moisturizer", brand: "The FormulaRx", asin: "B0BRSXK7S6", image: "/dermat/products/hydraveil.jpg" },
  "uv-doux": { id: "uv-doux", name: "UV Doux Sunscreen Gel SPF 50", brand: "Brinton", asin: "B01FS8F19S", image: "/dermat/products/uv-doux.jpg" },
  "light-fluid": { id: "light-fluid", name: "Light Fluid Sunscreen SPF 50", brand: "Minimalist", asin: "B0CX1YY234", image: "/dermat/products/light-fluid.jpg" },
  salicylic: { id: "salicylic", name: "Salicylic Acid 2% Serum", brand: "Minimalist", asin: "B08GG9M863", image: "/dermat/products/salicylic.jpg" },
  tyrodin: { id: "tyrodin", name: "Tyrodin Face Serum", brand: "Canixa", asin: "B0C393QZMY", image: "/dermat/products/tyrodin.jpg" },
  "barrier-plus": { id: "barrier-plus", name: "Barrier Plus Moisturizer", brand: "The FormulaRx", asin: "B0BRSTX8MH", image: "/dermat/products/barrier-plus.jpg" },
  kojivit: { id: "kojivit", name: "Kojivit Ultra Gel", brand: "Kojivit", asin: "B0G1KR21NG", image: "/dermat/products/tyrodin.jpg" },
};

export function amazonProductUrl(asin: string) {
  return `https://www.amazon.in/dp/${asin}`;
}

export function amazonCartUrl(asins: string[]) {
  const unique = [...new Set(asins)];
  const params = unique.map((asin, i) => `ASIN.${i + 1}=${asin}&Quantity.${i + 1}=1`).join("&");
  return `https://www.amazon.in/gp/aws/cart/add.html?${params}`;
}

export function scoreTone(score: number) {
  if (score <= 40) return "low";
  if (score <= 70) return "mid";
  return "ok";
}

export function caseById(id: CaseId) {
  return CASES.find((c) => c.id === id)!;
}

export function medicineById(id: string) {
  return MEDICINES.find((m) => m.id === id);
}

export const PRESCRIPTION_GEL_IDS = ["adapalene", "bpo", "adapalene-bpo", "adapalene-bpo-03", "adapalene-clinda"];

const RETINOID_IDS = ["adapalene", "adapalene-bpo", "adapalene-bpo-03", "adapalene-clinda", "triple", "isotretinoin"];
const GLYCOLIC_PAUSE_IDS = ["adapalene", "bpo", "adapalene-bpo", "adapalene-bpo-03", "adapalene-clinda", "azelaic", "triple", "isotretinoin"];
const SALICYLIC_PAUSE_IDS = ["bpo", "adapalene-bpo", "adapalene-bpo-03", "adapalene-clinda", "azelaic", "triple", "doxy", "azithro", "isotretinoin", "spiro", "txa"];

export function medicineProductWarnings(selectedMeds: string[], productIds: ProductId[], routineText: string) {
  const warnings: string[] = [];
  const products = new Set(productIds);
  const meds = new Set(selectedMeds);

  if (products.has("salicylic") && selectedMeds.some((id) => SALICYLIC_PAUSE_IDS.includes(id))) {
    warnings.push("Do not use Salicylic Acid 2% Serum with this prescription. Pause the serum.");
  } else if (products.has("salicylic") && meds.has("adapalene")) {
    warnings.push("Keep Salicylic Acid 2% Serum to mornings only while adapalene is used.");
  }

  if (products.has("tyrodin") && selectedMeds.some((id) => GLYCOLIC_PAUSE_IDS.includes(id))) {
    warnings.push("Do not use Tyrodin Face Serum with this prescription. Pause the glycolic serum.");
  }

  if (/retinol|retinoid/i.test(routineText) && selectedMeds.some((id) => RETINOID_IDS.includes(id))) {
    warnings.push("Do not use the current retinol product with this prescription. Stop that product first.");
  }

  return warnings;
}

export type RxLine = { dose: string; frequency: string; days: string };

export function defaultRxLine(id: string): RxLine {
  const med = medicineById(id);
  return {
    dose: med?.doseDefault ?? "",
    frequency: med?.frequencyDefault ?? "",
    days: med?.daysDefault ?? "",
  };
}
