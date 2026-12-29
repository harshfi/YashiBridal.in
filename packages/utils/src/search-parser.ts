import type { ParsedBridalIntent, ParsedIntentHighlight } from "@repo/types";
import {
  BRIDAL_COLOR_TAXONOMY,
  BRIDAL_EMBELLISHMENT_LEVELS,
  BRIDAL_EMBROIDERY_TECHNIQUES,
  BRIDAL_FABRICS,
  BRIDAL_MOTIFS,
  BRIDAL_OCCASIONS,
  BRIDAL_STYLES,
  DEFAULT_BRIDAL_SYNONYM_RULES,
  type BridalSynonymSeedEntry,
} from "./bridal-taxonomy";

const PHRASE_SYNONYM_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\blehnga\b/gi, "lehenga"],
  [/\blehanga\b/gi, "lehenga"],
  [/\blengha\b/gi, "lehenga"],
  [/\bghagra\b/gi, "lehenga"],
  [/\bdupata\b/gi, "dupatta"],
  [/\bodhni\b/gi, "dupatta"],
  [/\bchunni\b/gi, "dupatta"],
  [/\bjari\b/gi, "zari"],
  [/\bzardosi\b/gi, "zardozi"],
  [/\bjardosi\b/gi, "zardozi"],
  [/\bbanarsi\b/gi, "banarasi"],
  [/\bkanjeevaram\b/gi, "kanjivaram"],
  [/\bgotapatti\b/gi, "gota patti"],
  [/\bgotta patti\b/gi, "gota patti"],
  [/\bmehndi\b/gi, "mehendi"],
  [/\bminimal\b/gi, "minimalist"],
  [/\blight\s+weight\b/gi, "lightweight"],
  [/\bmulti\s*color\b/gi, "multicolour"],
  [/\bmulticolor\b/gi, "multicolour"],
  [/\boff\s+white\b/gi, "off-white"],
  [/\bbridal\s+wear\b/gi, "bridal wedding"],
  [/\bsari\b/gi, "saree"],
];

const CATEGORY_HINTS: Array<{ pattern: RegExp; slug: string; label: string }> = [
  { pattern: /\blehengas?\b/, slug: "bridal-lehengas", label: "Bridal Lehengas" },
  { pattern: /\bdupattas?\b|\bveils?\b/, slug: "heritage-dupattas", label: "Heritage Dupattas" },
  { pattern: /\bgowns?\b/, slug: "reception-gowns", label: "Reception Gowns" },
  { pattern: /\banarkalis?\b/, slug: "trousseau-anarkalis", label: "Trousseau Anarkalis" },
  { pattern: /\bshararas?\b/, slug: "silk-sharara-sets", label: "Silk Sharara Sets" },
  { pattern: /\bkanjivarams?\b|\bpatolas?\b/, slug: "kanjivaram-patola-sarees", label: "Kanjivaram & Patola Sarees" },
  { pattern: /\bbanarasi\b.*\bsarees?\b|\bsarees?\b/, slug: "banarasi-sarees", label: "Banarasi Sarees" },
  { pattern: /\bblouses?\b|\bcholis?\b|\bcapes?\b/, slug: "bridal-blouses-capes", label: "Bridal Blouses & Capes" },
  { pattern: /\bindo[\s-]western\b|\bdrapes?\b/, slug: "indo-western-drapes", label: "Indo-Western Drapes" },
];

const GENERIC_STOP_WORDS = new Set([
  "for",
  "with",
  "in",
  "and",
  "or",
  "of",
  "the",
  "a",
  "an",
  "outfit",
  "outfits",
  "dress",
  "dresses",
  "wear",
  "piece",
  "pieces",
  "set",
  "sets",
  "under",
  "below",
  "less",
  "than",
  "above",
  "over",
  "more",
  "between",
  "around",
  "rs",
  "inr",
  "rupees",
  "budget",
  "price",
  "style",
  "work",
  "embroidery",
]);

function parseRupeeTokenToPaise(rawNumber: string, unit?: string): number | undefined {
  const numeric = Number(rawNumber.replace(/,/g, ""));
  if (!Number.isFinite(numeric) || numeric <= 0) return undefined;
  const u = (unit ?? "").toLowerCase().trim();
  let rupees = numeric;
  if (u === "k") {
    rupees = numeric * 1000;
  } else if (u === "lakh" || u === "lakhs" || u === "lac" || u === "lacs") {
    rupees = numeric * 100000;
  }
  if (rupees < 500 || rupees > 50_000_000) return undefined;
  return Math.round(rupees * 100);
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsWholePhrase(haystack: string, phrase: string): boolean {
  const p = phrase.trim().toLowerCase();
  if (!p) return false;
  const re = new RegExp(`(?:^|\\b)${escapeRegex(p)}(?:$|\\b)`, "i");
  return re.test(haystack);
}

export function normalizeBridalQueryText(raw: string): string {
  let text = raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/₹/g, " rs ")
    .replace(/[^\w\s.-]/g, " ")
    .replace(/(?<!\d)\.|\.(?!\d)/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  for (const [pattern, replacement] of PHRASE_SYNONYM_REPLACEMENTS) {
    text = text.replace(pattern, replacement);
  }
  return text.replace(/\s+/g, " ").trim();
}

export function expandSynonyms(
  normalizedQuery: string,
  synonymRules: BridalSynonymSeedEntry[] = DEFAULT_BRIDAL_SYNONYM_RULES
): string[] {
  const out = new Set<string>();
  const tokens = normalizedQuery.split(" ").filter(Boolean);
  for (const token of tokens) out.add(token);

  for (const rule of synonymRules) {
    const matched = rule.terms.some((term) => containsWholePhrase(normalizedQuery, term.toLowerCase()));
    if (matched) {
      for (const term of rule.terms) {
        out.add(term.toLowerCase());
      }
    }
  }
  return Array.from(out);
}

export function parseBridalSearchQuery(
  rawQuery: string,
  synonymRules: BridalSynonymSeedEntry[] = DEFAULT_BRIDAL_SYNONYM_RULES
): ParsedBridalIntent {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return {
      rawQuery: "",
      normalizedQuery: "",
      expandedTerms: [],
      residualTokens: [],
      extractedColorFamilies: [],
      extractedShades: [],
      extractedFabrics: [],
      extractedEmbroidery: [],
      extractedOccasions: [],
      extractedStyles: [],
      extractedMotifs: [],
      extractedEmbellishmentLevels: [],
      extractedPaletteTones: [],
      extractedCategorySlugs: [],
      highlights: [],
    };
  }

  let normalized = normalizeBridalQueryText(trimmed);
  const highlights: ParsedIntentHighlight[] = [];
  const consumedPhrases: string[] = [];

  // 1. SKU pattern detection (e.g. YB-BL-001 or YB-BS-012-STD)
  let extractedSku: string | undefined;
  const skuMatch = /\b(yb[-_a-z0-9]{3,24})\b/i.exec(trimmed);
  if (skuMatch?.[1]) {
    extractedSku = skuMatch[1].toUpperCase();
    highlights.push({ type: "sku", value: extractedSku, label: `SKU: ${extractedSku}` });
  }

  // 2. Price range extraction
  let minPricePaise: number | undefined;
  let maxPricePaise: number | undefined;

  const betweenRe =
    /\b(?:between|from)\s+(?:rs\.?\s*)?([\d,]+(?:\.\d+)?)\s*(k|lakhs?|lacs?)?\s+(?:and|to|-)\s+(?:rs\.?\s*)?([\d,]+(?:\.\d+)?)\s*(k|lakhs?|lacs?)?\b/i;
  const maxRe =
    /\b(?:under|below|less\s+than|within|upto|up\s+to|max)\s+(?:rs\.?\s*)?([\d,]+(?:\.\d+)?)\s*(k|lakhs?|lacs?)?\b/i;
  const minRe =
    /\b(?:above|over|more\s+than|starting\s+from|min)\s+(?:rs\.?\s*)?([\d,]+(?:\.\d+)?)\s*(k|lakhs?|lacs?)?\b/i;

  const betweenMatch = betweenRe.exec(normalized);
  if (betweenMatch) {
    const low = parseRupeeTokenToPaise(betweenMatch[1]!, betweenMatch[2]);
    const high = parseRupeeTokenToPaise(betweenMatch[3]!, betweenMatch[4]);
    if (low && high) {
      minPricePaise = Math.min(low, high);
      maxPricePaise = Math.max(low, high);
      highlights.push({
        type: "price",
        value: `${minPricePaise}-${maxPricePaise}`,
        label: `₹${Math.round(minPricePaise / 100).toLocaleString("en-IN")} – ₹${Math.round(maxPricePaise / 100).toLocaleString("en-IN")}`,
      });
      normalized = normalized.replace(betweenMatch[0], " ").replace(/\s+/g, " ").trim();
    }
  } else {
    const maxMatch = maxRe.exec(normalized);
    if (maxMatch) {
      maxPricePaise = parseRupeeTokenToPaise(maxMatch[1]!, maxMatch[2]);
      if (maxPricePaise) {
        highlights.push({
          type: "price",
          value: `0-${maxPricePaise}`,
          label: `Under ₹${Math.round(maxPricePaise / 100).toLocaleString("en-IN")}`,
        });
        normalized = normalized.replace(maxMatch[0], " ").replace(/\s+/g, " ").trim();
      }
    }
    const minMatch = minRe.exec(normalized);
    if (minMatch) {
      minPricePaise = parseRupeeTokenToPaise(minMatch[1]!, minMatch[2]);
      if (minPricePaise) {
        highlights.push({
          type: "price",
          value: `${minPricePaise}+`,
          label: `Above ₹${Math.round(minPricePaise / 100).toLocaleString("en-IN")}`,
        });
        normalized = normalized.replace(minMatch[0], " ").replace(/\s+/g, " ").trim();
      }
    }
  }

  // 3. Colours & Exotic Shades + Broad Color Keywords
  const extractedShades = new Set<string>();
  const extractedColorFamilies = new Set<string>();
  const extractedPaletteTones = new Set<string>();

  // Sort shades longest alias/name first so "champagne gold" matches before "gold"
  const shadeCandidates: Array<{
    term: string;
    shadeName: string;
    colorFamily: string;
    hexPrimary: string;
  }> = [];

  for (const def of BRIDAL_COLOR_TAXONOMY) {
    shadeCandidates.push({
      term: def.shadeName.toLowerCase(),
      shadeName: def.shadeName,
      colorFamily: def.colorFamily,
      hexPrimary: def.hexPrimary,
    });
    for (const alias of def.aliases) {
      shadeCandidates.push({
        term: alias.toLowerCase(),
        shadeName: def.shadeName,
        colorFamily: def.colorFamily,
        hexPrimary: def.hexPrimary,
      });
    }
  }
  shadeCandidates.sort((a, b) => b.term.length - a.term.length);

  for (const cand of shadeCandidates) {
    if (containsWholePhrase(normalized, cand.term)) {
      if (!extractedShades.has(cand.shadeName)) {
        extractedShades.add(cand.shadeName);
        extractedColorFamilies.add(cand.colorFamily);
        highlights.push({
          type: "shade",
          value: cand.shadeName,
          label: cand.shadeName,
          hex: cand.hexPrimary,
        });
      }
      consumedPhrases.push(cand.term);
    }
  }

  const BROAD_FAMILY_KEYWORDS: Array<{ keyword: string; family: string; hex: string }> = [
    { keyword: "red", family: "Crimson & Maroon", hex: "#9E1B24" },
    { keyword: "pink", family: "Rose & Pink", hex: "#D87A8A" },
    { keyword: "green", family: "Emerald & Sage", hex: "#196146" },
    { keyword: "blue", family: "Royal & Midnight Blue", hex: "#1E3F8A" },
    { keyword: "purple", family: "Lavender & Plum", hex: "#5C2A4E" },
    { keyword: "gold", family: "Antique Gold & Metallic", hex: "#B89352" },
    { keyword: "white", family: "Ivory & Champagne", hex: "#F4EFE4" },
    { keyword: "yellow", family: "Peach & Terracotta", hex: "#D99B26" },
    { keyword: "orange", family: "Peach & Terracotta", hex: "#E57A67" },
  ];

  for (const entry of BROAD_FAMILY_KEYWORDS) {
    if (containsWholePhrase(normalized, entry.keyword) && !extractedColorFamilies.has(entry.family)) {
      extractedColorFamilies.add(entry.family);
      highlights.push({
        type: "colorFamily",
        value: entry.family,
        label: entry.family,
        hex: entry.hex,
      });
      consumedPhrases.push(entry.keyword);
    }
  }

  for (const tone of ["Pastel", "Jewel-Tone", "Earthy", "Metallic"] as const) {
    const keyword = tone === "Jewel-Tone" ? "jewel" : tone.toLowerCase();
    if (containsWholePhrase(normalized, keyword)) {
      extractedPaletteTones.add(tone);
      highlights.push({ type: "paletteTone", value: tone, label: tone });
      consumedPhrases.push(keyword);
    }
  }

  // 4. Fabrics
  const extractedFabrics = new Set<string>();
  const sortedFabrics = [...BRIDAL_FABRICS].sort((a, b) => b.length - a.length);
  for (const fabric of sortedFabrics) {
    const lower = fabric.toLowerCase();
    if (containsWholePhrase(normalized, lower)) {
      // Avoid matching generic "Silk" if a specific silk weave like "Banarasi Silk" was already matched
      if (lower === "silk" && Array.from(extractedFabrics).some((f) => f.toLowerCase().includes("silk"))) {
        continue;
      }
      extractedFabrics.add(fabric);
      highlights.push({ type: "fabric", value: fabric, label: fabric });
      consumedPhrases.push(lower);
    }
  }

  // 5. Embroidery & Craft
  const extractedEmbroidery = new Set<string>();
  const sortedEmbroidery = [...BRIDAL_EMBROIDERY_TECHNIQUES].sort((a, b) => b.length - a.length);
  for (const craft of sortedEmbroidery) {
    const lower = craft.toLowerCase();
    if (containsWholePhrase(normalized, lower)) {
      extractedEmbroidery.add(craft);
      highlights.push({ type: "embroidery", value: craft, label: craft });
      consumedPhrases.push(lower);
    }
  }

  // 6. Occasions
  const extractedOccasions = new Set<string>();
  for (const occ of BRIDAL_OCCASIONS) {
    const lower = occ.toLowerCase();
    if (containsWholePhrase(normalized, lower)) {
      extractedOccasions.add(occ);
      highlights.push({ type: "occasion", value: occ, label: occ });
      consumedPhrases.push(lower);
    }
  }
  if (containsWholePhrase(normalized, "bridal") && !extractedOccasions.has("Wedding")) {
    extractedOccasions.add("Wedding");
    highlights.push({ type: "occasion", value: "Wedding", label: "Wedding / Bridal" });
  }

  // 7. Styles, Motifs, Embellishment Level, Category hints
  const extractedStyles = new Set<string>();
  for (const st of BRIDAL_STYLES) {
    const lower = st.toLowerCase();
    const matchTarget = lower === "mughal-inspired" ? "mughal" : lower;
    if (containsWholePhrase(normalized, matchTarget)) {
      extractedStyles.add(st);
      highlights.push({ type: "style", value: st, label: st });
      consumedPhrases.push(matchTarget);
    }
  }

  const extractedMotifs = new Set<string>();
  for (const m of BRIDAL_MOTIFS) {
    const lower = m.toLowerCase();
    if (containsWholePhrase(normalized, lower)) {
      extractedMotifs.add(m);
      highlights.push({ type: "motif", value: m, label: `${m} Motif` });
      consumedPhrases.push(lower);
    }
  }

  const extractedEmbellishmentLevels = new Set<string>();
  for (const lvl of BRIDAL_EMBELLISHMENT_LEVELS) {
    const lower = lvl.toLowerCase();
    if (containsWholePhrase(normalized, lower)) {
      extractedEmbellishmentLevels.add(lvl);
      highlights.push({ type: "embellishment", value: lvl, label: `${lvl} Work` });
      consumedPhrases.push(lower);
    }
  }

  const extractedCategorySlugs = new Set<string>();
  for (const hint of CATEGORY_HINTS) {
    if (hint.pattern.test(normalized)) {
      extractedCategorySlugs.add(hint.slug);
      highlights.push({ type: "category", value: hint.slug, label: hint.label });
    }
  }

  // Compute residual free-text tokens (names like Maharani, Zardozi fallback, etc.)
  const consumedTokenSet = new Set(
    consumedPhrases.flatMap((p) => p.split(/\s+/)).filter(Boolean)
  );
  const residualTokens = normalized
    .split(/\s+/)
    .filter(
      (t) =>
        t.length >= 2 &&
        !GENERIC_STOP_WORDS.has(t) &&
        !consumedTokenSet.has(t)
    );

  return {
    rawQuery: trimmed,
    normalizedQuery: normalized,
    expandedTerms: expandSynonyms(normalized, synonymRules),
    residualTokens,
    extractedColorFamilies: Array.from(extractedColorFamilies),
    extractedShades: Array.from(extractedShades),
    extractedFabrics: Array.from(extractedFabrics),
    extractedEmbroidery: Array.from(extractedEmbroidery),
    extractedOccasions: Array.from(extractedOccasions),
    extractedStyles: Array.from(extractedStyles),
    extractedMotifs: Array.from(extractedMotifs),
    extractedEmbellishmentLevels: Array.from(extractedEmbellishmentLevels),
    extractedPaletteTones: Array.from(extractedPaletteTones),
    extractedCategorySlugs: Array.from(extractedCategorySlugs),
    extractedSku,
    minPricePaise,
    maxPricePaise,
    highlights,
  };
}
