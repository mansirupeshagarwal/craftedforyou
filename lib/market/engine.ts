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
      { ...night, product: "salicylic", why: `Your breakouts score is ${breakouts} out of 100. Under 70, we treat active pimples before anything else.` },
    ];
    if (acneMarks) {
      picks.push({
        ...morning,
        product: "niacinamide",
        why: "You told us pimples leave marks on your skin. This one is for those marks, once the pimples are under control.",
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
    const why = `Your ${pigmentation <= evenness ? "pigmentation" : "even tone"} score is ${tone} out of 100, so ${acneMarks ? "fading acne marks" : "fading dark spots"} is your main goal.`;
    return {
      concern,
      picks: [
        a.sensitive
          ? { ...night, product: "arbutin", why: `${why} You said your skin is sensitive, so we chose the gentler serum.` }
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
          ? { ...night, product: "retinol", why: `Your fine lines score is ${lines} out of 100. You are 25 or over, so a low-strength retinol fits.` }
          : { ...night, product: "peptides", why: `Your fine lines score is ${lines} out of 100. You are under 25, so we chose peptides instead of retinol.` },
      ],
      tips: [],
    };
  }

  if (acneMarks) {
    return {
      concern: "Keeping acne marks away",
      picks: [{ ...morning, product: "niacinamide", why: "Your tone score is good, but you get marks after pimples. This helps keep new ones away." }],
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
          why: pores < 90
              ? `Your pores score is ${pores} out of 100. This serum is our pick for oil and visible pores.`
              : `Your skin is ${a.skinType} and your breakouts score is ${breakouts} out of 100. This serum is our pick for extra oil.`,
        },
      ],
      tips: [],
    };
  }

  if (tone < 90) {
    return {
      concern: "Dull skin",
      picks: [{ ...morning, product: "vitamin-c", why: `Your tone score is ${tone} out of 100, which is mildly uneven. This serum is our pick for dull skin.` }],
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
    ? { step: "moisturise", product: "cetaphil", why: "Your skin is dry, so you need a rich cream rather than a light gel.", ...both, note: "Mainly at night" }
    : { step: "moisturise", product: "hydraveil", why: `Your skin is ${a.skinType}, so a light gel suits it better than a heavy cream.`, ...both };
  const mildSunscreen: Pick = {
    step: "sunscreen",
    product: "spf60",
    why: a.sensitive
      ? "Everyone needs sunscreen each morning. You said your skin is sensitive, so this is our match."
      : `Everyone needs sunscreen each morning. This is our match for ${a.skinType} skin.`,
    am: true,
    pm: false,
  };

  if (reasons.length) {
    return {
      route: "dermatologist",
      reasons,
      concern: null,
      picks: [
        { step: "cleanse", product: "cerave", why: "You should speak to a dermatologist first. This is a gentle cleanser to use until then.", ...both },
        moisturiser,
        { ...mildSunscreen, why: "Sun can make marks darker. This protects your skin while you wait for the dermatologist." },
      ],
      tips: ["No treatment serum, retinol or eye cream until the dermatologist decides."],
    };
  }

  const treatment = treat(a);
  const picks: Pick[] = [
    dry || a.sensitive
      ? { step: "cleanse", product: "cerave", why: `Your skin is ${a.sensitive ? "sensitive" : "dry"}, so you need a gentle cleanser that doesn't foam.`, ...both }
      : { step: "cleanse", product: "simple", why: `Your skin is ${a.skinType}. This washes off oil and dirt and is mild enough for twice a day.`, ...both },
    ...treatment.picks,
  ];

  if (a.scores.hydration < 70) {
    picks.push({
      step: "hydrate",
      product: "hyaluronic",
      why: `Your hydration score is ${a.scores.hydration} out of 100. Under 70, we add a serum that holds water in the skin.`,
      ...both,
    });
  }

  picks.push(moisturiser);
  picks.push(
    oily && !a.sensitive
      ? { step: "sunscreen", product: "deconstruct", why: `Everyone needs sunscreen each morning. Your skin is ${a.skinType}, so we chose a light gel.`, am: true, pm: false }
      : mildSunscreen,
  );

  const tips = [...treatment.tips];
  if (a.puffyEyes) {
    picks.push({ step: "eyes", product: "barrier-plus", why: "Your results show puffiness under the eyes. This is our pick for that.", am: true, pm: false });
  }
  if (a.darkCircles && a.age >= 25) {
    picks.push({ step: "eyes", product: "eye-cream", why: "Your results show dark circles. You are 25 or over, so an eye cream with retinal fits.", am: false, pm: true });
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
