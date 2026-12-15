import market from "@/data/seo/nepal-market.json";
import sunglasses from "@/data/seo/sunglasses.json";
import powerGlasses from "@/data/seo/power-glasses.json";
import bluecut from "@/data/seo/bluecut.json";
import contactLens from "@/data/seo/contact-lens.json";

export type ProductCategory = "sunglasses" | "powerglasses" | "bluecut" | "contactlens";
export type ProductDraft = {
  name: string; category: ProductCategory; price?: number; image?: string; desc: string;
  tag?: string; shape?: string; gender?: string; material?: string; frameColour?: string;
  features: string[]; seo: { title: string; metaDescription: string; slug: string; primaryKeyword: string; secondaryKeywords: string[]; language: string };
  faqs: { question: string; answer: string; verified: boolean }[]; missingInformation: string[]; status: "draft";
};

const libraries = { sunglasses, powerglasses: powerGlasses, bluecut, contactlens: contactLens } as const;
const clean = (value: string) => value.replace(/\s+/g, " ").trim();
const slugify = (value: string) => clean(value).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function detectCategory(text: string): ProductCategory {
  const value = text.toLowerCase();
  if (/contact\s?lens|contacts|lens(es)?\b/.test(value)) return "contactlens";
  if (/blue.?cut|blue.?light|computer glasses/.test(value)) return "bluecut";
  if (/sun.?glass|aviator|wayfarer|polarized|polarised/.test(value)) return "sunglasses";
  return "powerglasses";
}

export function generateLocalDraft(input: string, categoryOverride?: ProductCategory): ProductDraft {
  const source = clean(input);
  const category = categoryOverride || detectCategory(source);
  const lower = source.toLowerCase();
  const priceMatch = source.match(/(?:npr|rs\.?|रु\.?|price)\s*([0-9][0-9,]*)|([0-9][0-9,]*)\s*(?:npr|rupees?)/i);
  const priceValue = priceMatch?.[1] || priceMatch?.[2];
  const price = priceValue ? Number(priceValue.replace(/,/g, "")) : undefined;
  const gender = /\bmen'?s?\b|\bmale\b|पुरुष/i.test(source) ? "men" : /\bwomen'?s?\b|\bfemale\b|महिला/i.test(source) ? "women" : /\bunisex\b/i.test(source) ? "unisex" : undefined;
  const shapeList = ["aviator","wayfarer","rectangular","rectangle","round","square","cat-eye","browline","oval","geometric","oversized"];
  const shape = shapeList.find((item) => lower.includes(item));
  const colours = ["black","brown","gold","silver","transparent","clear","tortoise","blue","green","grey","gray"];
  const frameColour = colours.find((item) => lower.includes(item));
  const materialList = ["acetate","metal","titanium","tr90","plastic","stainless steel"];
  const material = materialList.find((item) => lower.includes(item));
  const features = [shape, frameColour, material, /lightweight/i.test(source) ? "lightweight" : undefined].filter((item): item is string => Boolean(item));
  const library = libraries[category];
  const primaryKeyword = library.primaryKeywords[0]?.keyword || "eyewear";
  const withoutPrice = priceMatch ? source.replace(priceMatch[0], " ") : source;
  const name = clean(withoutPrice.replace(/\b(?:price|cost)\b/gi, " ")).replace(/[,.]+$/g, "").slice(0, 95);
  const categoryLabel = category === "bluecut" ? "Blue Cut Glasses" : category === "sunglasses" ? "Sunglasses" : category === "contactlens" ? "Contact Lenses" : "Eyeglasses";
  const title = clean(name.toLowerCase().includes(categoryLabel.toLowerCase()) ? name : `${name} | ${categoryLabel}`).slice(0, 70);
  const faqQuestions = library.faqTopics.slice(0, 4);
  const missingInformation = category === "contactlens"
    ? ["Brand", "Power", "Base curve", "Diameter", "Pack size", "Expiry date"].filter((key) => !new RegExp(key.replace(/ /g, ".*"), "i").test(source))
    : [...(!material ? ["Frame material"] : []), ...(category === "sunglasses" ? ["UV rating confirmation"] : ["Verified lens specifications"]), "Product image"];
  const desc = `${name}. Explore this ${category === "sunglasses" ? "sunglasses" : category === "bluecut" ? "blue-cut eyewear" : category === "contactlens" ? "contact lens" : "eyeglasses"} option at New Optic Corner. ${features.length ? `Known details: ${features.join(", ")}. ` : ""}Check the available product specifications, fit and price before ordering. Available for customers shopping in Nepal.`;
  return {
    name, category, ...(price ? { price } : {}), desc, ...(shape ? { shape } : {}), ...(gender ? { gender } : {}),
    ...(material ? { material } : {}), ...(frameColour ? { frameColour } : {}), features,
    seo: { title, metaDescription: `${name}. View product details, available options and current price at New Optic Corner, Nepal.`.slice(0, 160), slug: slugify(name), primaryKeyword, secondaryKeywords: library.primaryKeywords.slice(1).map((item) => item.keyword), language: "en" },
    faqs: faqQuestions.map((question) => ({ question, answer: "Please confirm the product-specific details with New Optic Corner before ordering.", verified: false })),
    missingInformation, status: "draft"
  };
}

export function findKeywordSuggestions(category: ProductCategory, text: string) {
  const library = libraries[category];
  const tokens = new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  const base = library.primaryKeywords.map((item) => ({
    ...item,
    relevance: item.keyword.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).filter((token) => tokens.has(token)).length
  }));
  const canonical = category === "bluecut" ? "blue cut glasses" : category === "powerglasses" ? "eyeglasses" : category === "contactlens" ? "contact lenses" : "sunglasses";
  const related = market.synonyms
    .filter((item) => item.canonical === canonical)
    .flatMap((item) => item.terms.map((term) => ({
      keyword: term,
      language: /[चसनब्लुप]/.test(term) ? "ne" : /chasma|lens/i.test(term) ? "ne-Latn" : "en",
      intent: "commercial", priority: "medium", evidence: "synonym-library", relevance: 1
    })));
  const localTerms = market.localIntentModifiers.slice(0, 3).map((item) => ({
    keyword: item.term, language: item.language, intent: item.intent,
    priority: "medium", evidence: "local-intent-library", relevance: 0
  }));
  return [...base, ...related, ...localTerms]
    .sort((a, b) => b.relevance - a.relevance || (a.priority === "high" ? -1 : 1));
}
