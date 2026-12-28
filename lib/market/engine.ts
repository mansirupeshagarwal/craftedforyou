import type { ProductId, Step } from "./catalog";

export type SkinType = "oily" | "combination" | "normal" | "dry";
export type Marks = "none" | "brown" | "acne" | "patches" | "pits" | "changing";

/** 0 to 100. Higher is healthier. */
export type Scores = {
  breakouts: number;
  pigmentation: number;
  evenness: number;
  lines: number;
  pores: number;
  hydration: number;
};

export type Answers = {
  age: number;
  skinType: SkinType;
  sensitive: boolean;
  marks: Marks;
  prescription: boolean;
  pregnant: boolean;
  puffyEyes: boolean;
  darkCircles: boolean;
  scores: Scores;
};

export type Pick = {
  step: Step;
  product: ProductId;
  why: string;
  am: boolean;
  pm: boolean;
  note?: string;
};

export type Plan = {
  route: "buy" | "dermatologist";
  /** Why the dermatologist comes first. Empty on the buy route. */
  reasons: string[];
  concern: string | null;
  picks: Pick[];
  tips: string[];
};

function dermatReasons(a: Answers) {
  const { breakouts, pigmentation, evenness } = a.scores;
  const reasons: string[] = [];
  if (a.age < 18) reasons.push("You are under 18");
  if (a.pregnant) reasons.push("You are pregnant or breastfeeding");
  if (a.prescription) reasons.push("You are on a skin prescription");
  if (breakouts < 50) reasons.push(`Severe breakouts (score ${breakouts})`);
  if (pigmentation < 40) reasons.push(`Heavy pigmentation (score ${pigmentation})`);
  if (evenness < 40) reasons.push(`Very uneven tone (score ${evenness})`);
  if (a.marks === "patches") reasons.push("Matching brown patches on both cheeks, which may be melasma");
  if (a.marks === "pits") reasons.push("Dents or pits left by acne");
  if (a.marks === "changing") reasons.push("A mark that grows, bleeds, itches or changes colour");
  return reasons;
}

/** Step 2: stop at the first box that fits, from the left. */
function treat(a: Answers): { concern: string | null; picks: Pick[]; tips: string[] } {
  const { breakouts, pigmentation, evenness, lines, pores } = a.scores;
  const tone = Math.min(pigmentation, evenness);
  const acneMarks = a.marks === "acne";
  const night = { step: "treat", am: false, pm: true } as const;
  const morning = { step: "treat", am: true, pm: false } as const;
  const markTips = [
    "Use the night serum every other night for the first 2 weeks.",
    "Never use two mark serums together.",
    "Judge the marks at 8 weeks. If nothing has changed, see the dermatologist.",
  ];

  if (breakouts < 70) {
    const picks: Pick[] = [
      { ...night, product: "salicylic", why: `Your breakouts score is ${breakouts}. Clearing pimples comes first.` },
    ];
    if (acneMarks) {
      picks.push({
        ...morning,
        product: "niacinamide",
        why: "For the marks pimples leave behind.",
        note: "Start 2 weeks after the night serum",
      });
    }
    return {
      concern: acneMarks ? "Breakouts and acne marks" : "Breakouts",
      picks,
      tips: [
        // The sheet leaves this open for the dermatologist, so ask for a check first.
        ...(a.sensitive ? ["Your skin is sensitive. Check with a dermatologist before you start salicylic acid."] : []),
        ...(acneMarks
          ? [...markTips, "Move on to a mark serum when your breakouts score reaches 70. Stop the salicylic acid then."]
          : []),
      ],
    };
  }

  if (tone < 70) {
    const concern = acneMarks ? "Acne marks" : "Pigmentation";
    const why = `Your ${pigmentation <= evenness ? "pigmentation" : "even tone"} score is ${tone}.`;
    return {
      concern,
      picks: [
        a.sensitive
          ? { ...night, product: "arbutin", why: `${why} This is the pick for sensitive skin.` }
          : { ...night, product: "tyrodin", why },
      ],
      tips: acneMarks
        ? [...markTips, "When the score reaches 70, stop this serum and switch to niacinamide in the morning."]
        : markTips,
    };
  }

  if (lines < 90) {
    return {
      concern: "Fine lines",
      picks: [
        a.age >= 25
          ? { ...night, product: "retinol", why: `Your fine lines score is ${lines} and you are 25 or over.` }
          : { ...night, product: "peptides", why: `Your fine lines score is ${lines} and you are under 25.` },
      ],
      tips: [],
    };
  }

  if (acneMarks) {
    return {
      concern: "Keeping acne marks away",
      picks: [{ ...morning, product: "niacinamide", why: "Your marks have faded. This helps keep them away." }],
      tips: [],
    };
  }

  const oily = a.skinType === "oily" || a.skinType === "combination";
  if (pores < 90 || (oily && breakouts < 90)) {
    return {
      concern: "Oil and pores",
      picks: [
        {
          ...night,
          product: "niacinamide",
          why: pores < 90 ? `Your pores score is ${pores}.` : `Your skin is ${a.skinType} with a breakouts score of ${breakouts}.`,
        },
      ],
      tips: [],
    };
  }

  if (tone < 90) {
    return {
      concern: "Dull skin",
      picks: [{ ...morning, product: "vitamin-c", why: `Mild uneven tone, with a score of ${tone}.` }],
      tips: [],
    };
  }

  return { concern: null, picks: [], tips: [] };
}

export function buildPlan(a: Answers): Plan {
  const both = { am: true, pm: true };
  const dry = a.skinType === "dry";
  const oily = a.skinType === "oily" || a.skinType === "combination";
  const reasons = dermatReasons(a);

  const moisturiser: Pick = dry
    ? { step: "moisturise", product: "cetaphil", why: "For dry skin.", ...both, note: "Mainly at night" }
    : { step: "moisturise", product: "hydraveil", why: `A gel for ${a.skinType} skin.`, ...both };
  const mildSunscreen: Pick = {
    step: "sunscreen",
    product: "spf60",
    why: a.sensitive ? "For sensitive skin." : `For ${a.skinType} skin.`,
    am: true,
    pm: false,
  };

  if (reasons.length) {
    return {
      route: "dermatologist",
      reasons,
      concern: null,
      picks: [
        { step: "cleanse", product: "cerave", why: "A basic cleanser until the call.", ...both },
        moisturiser,
        { ...mildSunscreen, why: "Basic sun protection until the call." },
      ],
      tips: ["No treatment serum, retinol or eye cream until the dermatologist decides."],
    };
  }

  const treatment = treat(a);
  const picks: Pick[] = [
    dry || a.sensitive
      ? { step: "cleanse", product: "cerave", why: `For ${a.sensitive ? "sensitive" : "dry"} skin.`, ...both }
      : { step: "cleanse", product: "simple", why: `For ${a.skinType} skin.`, ...both },
    ...treatment.picks,
  ];

  if (a.scores.hydration < 70) {
    picks.push({
      step: "hydrate",
      product: "hyaluronic",
      why: `Your hydration score is ${a.scores.hydration}.`,
      ...both,
    });
  }

  picks.push(moisturiser);
  picks.push(
    oily && !a.sensitive
      ? { step: "sunscreen", product: "deconstruct", why: `A gel for ${a.skinType} skin.`, am: true, pm: false }
      : mildSunscreen,
  );

  const tips = [...treatment.tips];
  if (a.puffyEyes) {
    picks.push({ step: "eyes", product: "barrier-plus", why: "For puffy or dry eyes.", am: true, pm: false });
  }
  if (a.darkCircles && a.age >= 25) {
    picks.push({ step: "eyes", product: "eye-cream", why: "For dark circles or eye lines.", am: false, pm: true });
  }
  if (a.darkCircles && a.age < 25) {
    tips.push("The dark circles cream contains retinal, so we only suggest it from age 25.");
  }

  return {
    route: "buy",
    reasons: [],
    concern: treatment.concern,
    picks,
    tips: [...tips, "Outdoors, apply sunscreen again every 2 to 3 hours."],
  };
}
