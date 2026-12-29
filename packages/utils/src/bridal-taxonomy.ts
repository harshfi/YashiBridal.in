export interface BridalColorSeedEntry {
  shadeName: string;
  slug: string;
  colorFamily: string;
  hexPrimary: string;
  hexSecondary?: string | null;
  isDualTone: boolean;
  isMetallic: boolean;
  isMulticolour: boolean;
  paletteTone: "Jewel-Tone" | "Pastel" | "Metallic" | "Earthy" | "Neutral";
  aliases: string[];
  displayOrder: number;
}

export const BRIDAL_COLOR_FAMILIES = [
  "Crimson & Maroon",
  "Rose & Pink",
  "Ivory & Champagne",
  "Emerald & Sage",
  "Royal & Midnight Blue",
  "Lavender & Plum",
  "Antique Gold & Metallic",
  "Peach & Terracotta",
  "Multicolour & Ombre",
] as const;

export const BRIDAL_COLOR_TAXONOMY: BridalColorSeedEntry[] = [
  // Crimson & Maroon
  {
    shadeName: "Sindoori Crimson",
    slug: "sindoori-crimson",
    colorFamily: "Crimson & Maroon",
    hexPrimary: "#B21F28",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["sindoori", "sindoor red", "crimson red", "bridal red"],
    displayOrder: 1,
  },
  {
    shadeName: "Crimson",
    slug: "crimson",
    colorFamily: "Crimson & Maroon",
    hexPrimary: "#9E1B24",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["lal", "chilli red", "bright red"],
    displayOrder: 2,
  },
  {
    shadeName: "Scarlet",
    slug: "scarlet",
    colorFamily: "Crimson & Maroon",
    hexPrimary: "#C92A2A",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["scarlet red", "vermilion", "vermilion red"],
    displayOrder: 3,
  },
  {
    shadeName: "Ruby",
    slug: "ruby",
    colorFamily: "Crimson & Maroon",
    hexPrimary: "#9B111E",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["ruby red", "manik"],
    displayOrder: 4,
  },
  {
    shadeName: "Wine",
    slug: "wine",
    colorFamily: "Crimson & Maroon",
    hexPrimary: "#5E1929",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["deep wine", "sangria", "claret"],
    displayOrder: 5,
  },
  {
    shadeName: "Burgundy",
    slug: "burgundy",
    colorFamily: "Crimson & Maroon",
    hexPrimary: "#6D1A2B",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["merlot", "oxblood"],
    displayOrder: 6,
  },
  {
    shadeName: "Maroon",
    slug: "maroon",
    colorFamily: "Crimson & Maroon",
    hexPrimary: "#6B1D24",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["deep maroon", "royal maroon", "meheroon"],
    displayOrder: 7,
  },
  {
    shadeName: "Vermilion Red & Gold",
    slug: "vermilion-red-gold",
    colorFamily: "Crimson & Maroon",
    hexPrimary: "#B82924",
    hexSecondary: "#C7A35B",
    isDualTone: true,
    isMetallic: true,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["vermilion gold", "red and gold", "crimson gold"],
    displayOrder: 8,
  },

  // Rose & Pink
  {
    shadeName: "Rose Pink",
    slug: "rose-pink",
    colorFamily: "Rose & Pink",
    hexPrimary: "#D87A8A",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Pastel",
    aliases: ["gulabi", "tea rose", "soft rose"],
    displayOrder: 10,
  },
  {
    shadeName: "Blush",
    slug: "blush",
    colorFamily: "Rose & Pink",
    hexPrimary: "#F2C6CE",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Pastel",
    aliases: ["blush pink", "powder pink", "pastel pink", "baby pink"],
    displayOrder: 11,
  },
  {
    shadeName: "Dusty Rose",
    slug: "dusty-rose",
    colorFamily: "Rose & Pink",
    hexPrimary: "#C48A92",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Pastel",
    aliases: ["old rose", "antique rose", "muted rose"],
    displayOrder: 12,
  },
  {
    shadeName: "Fuchsia",
    slug: "fuchsia",
    colorFamily: "Rose & Pink",
    hexPrimary: "#C1277A",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["hot pink", "shocking pink", "magenta"],
    displayOrder: 13,
  },
  {
    shadeName: "Rani Pink",
    slug: "rani-pink",
    colorFamily: "Rose & Pink",
    hexPrimary: "#C91F6C",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["rani", "royal pink", "jaipuri pink"],
    displayOrder: 14,
  },
  {
    shadeName: "Blush Rose & Ivory",
    slug: "blush-rose-ivory",
    colorFamily: "Rose & Pink",
    hexPrimary: "#E5B4BF",
    hexSecondary: "#F4EFE4",
    isDualTone: true,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Pastel",
    aliases: ["blush ivory", "pink and ivory"],
    displayOrder: 15,
  },

  // Ivory & Champagne
  {
    shadeName: "Ivory",
    slug: "ivory",
    colorFamily: "Ivory & Champagne",
    hexPrimary: "#F4EFE4",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Neutral",
    aliases: ["natural ivory", "bridal ivory", "milk white"],
    displayOrder: 20,
  },
  {
    shadeName: "Pearl",
    slug: "pearl",
    colorFamily: "Ivory & Champagne",
    hexPrimary: "#EAE4D7",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Neutral",
    aliases: ["pearl white", "moti", "oyster pearl"],
    displayOrder: 21,
  },
  {
    shadeName: "Champagne",
    slug: "champagne",
    colorFamily: "Ivory & Champagne",
    hexPrimary: "#E7D4B5",
    hexSecondary: "#C7A35B",
    isDualTone: false,
    isMetallic: true,
    isMulticolour: false,
    paletteTone: "Metallic",
    aliases: ["champagne gold", "champagne shimmer", "champagne beige"],
    displayOrder: 22,
  },
  {
    shadeName: "Cream",
    slug: "cream",
    colorFamily: "Ivory & Champagne",
    hexPrimary: "#F5EEDB",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Neutral",
    aliases: ["creamy ivory", "warm cream", "sandstone cream"],
    displayOrder: 23,
  },
  {
    shadeName: "Off-White",
    slug: "off-white",
    colorFamily: "Ivory & Champagne",
    hexPrimary: "#F2EFE9",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Neutral",
    aliases: ["offwhite", "kora white", "ecru"],
    displayOrder: 24,
  },

  // Emerald & Sage
  {
    shadeName: "Emerald",
    slug: "emerald",
    colorFamily: "Emerald & Sage",
    hexPrimary: "#196146",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["emerald green", "panna green", "bottle green", "forest green"],
    displayOrder: 30,
  },
  {
    shadeName: "Sage",
    slug: "sage",
    colorFamily: "Emerald & Sage",
    hexPrimary: "#8EA085",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Pastel",
    aliases: ["sage green", "celadon", "soft sage"],
    displayOrder: 31,
  },
  {
    shadeName: "Olive",
    slug: "olive",
    colorFamily: "Emerald & Sage",
    hexPrimary: "#5F6A40",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Earthy",
    aliases: ["olive green", "mehendi green", "moss green"],
    displayOrder: 32,
  },
  {
    shadeName: "Mint",
    slug: "mint",
    colorFamily: "Emerald & Sage",
    hexPrimary: "#9AC4B0",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Pastel",
    aliases: ["mint green", "aqua mint", "pastel green"],
    displayOrder: 33,
  },
  {
    shadeName: "Pistachio",
    slug: "pistachio",
    colorFamily: "Emerald & Sage",
    hexPrimary: "#B6C792",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Pastel",
    aliases: ["pista", "pista green", "pistachio green"],
    displayOrder: 34,
  },

  // Royal & Midnight Blue
  {
    shadeName: "Royal Blue",
    slug: "royal-blue",
    colorFamily: "Royal & Midnight Blue",
    hexPrimary: "#1E3F8A",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["sapphire blue", "cobalt blue", "neela"],
    displayOrder: 40,
  },
  {
    shadeName: "Midnight Blue",
    slug: "midnight-blue",
    colorFamily: "Royal & Midnight Blue",
    hexPrimary: "#162447",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["midnight navy", "indigo", "deep navy", "navy blue"],
    displayOrder: 41,
  },
  {
    shadeName: "Teal",
    slug: "teal",
    colorFamily: "Royal & Midnight Blue",
    hexPrimary: "#1D6E73",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["peacock blue", "rama green", "peacock teal"],
    displayOrder: 42,
  },
  {
    shadeName: "Turquoise",
    slug: "turquoise",
    colorFamily: "Royal & Midnight Blue",
    hexPrimary: "#2F9DA2",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["firoza", "feroza", "ice blue", "powder blue"],
    displayOrder: 43,
  },

  // Lavender & Plum
  {
    shadeName: "Lavender",
    slug: "lavender",
    colorFamily: "Lavender & Plum",
    hexPrimary: "#B39AC7",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Pastel",
    aliases: ["pastel lavender", "soft violet", "wisteria"],
    displayOrder: 50,
  },
  {
    shadeName: "Lilac",
    slug: "lilac",
    colorFamily: "Lavender & Plum",
    hexPrimary: "#C7AED4",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Pastel",
    aliases: ["orchids lilac", "pale lilac"],
    displayOrder: 51,
  },
  {
    shadeName: "Mauve",
    slug: "mauve",
    colorFamily: "Lavender & Plum",
    hexPrimary: "#9D7B8E",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Pastel",
    aliases: ["dusty mauve", "muted purple", "ash lavender"],
    displayOrder: 52,
  },
  {
    shadeName: "Plum",
    slug: "plum",
    colorFamily: "Lavender & Plum",
    hexPrimary: "#5C2A4E",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Jewel-Tone",
    aliases: ["deep plum", "jamun", "eggplant", "aubergine"],
    displayOrder: 53,
  },

  // Antique Gold & Metallic
  {
    shadeName: "Antique Gold",
    slug: "antique-gold",
    colorFamily: "Antique Gold & Metallic",
    hexPrimary: "#B89352",
    hexSecondary: "#E3CBA0",
    isDualTone: false,
    isMetallic: true,
    isMulticolour: false,
    paletteTone: "Metallic",
    aliases: ["gold", "tissue gold", "sona", "champagne gold"],
    displayOrder: 60,
  },
  {
    shadeName: "Rose Gold",
    slug: "rose-gold",
    colorFamily: "Antique Gold & Metallic",
    hexPrimary: "#C98A7C",
    hexSecondary: "#E8B7AC",
    isDualTone: false,
    isMetallic: true,
    isMulticolour: false,
    paletteTone: "Metallic",
    aliases: ["rosegold", "copper rose"],
    displayOrder: 61,
  },
  {
    shadeName: "Copper",
    slug: "copper",
    colorFamily: "Antique Gold & Metallic",
    hexPrimary: "#B46949",
    isDualTone: false,
    isMetallic: true,
    isMulticolour: false,
    paletteTone: "Metallic",
    aliases: ["tambak", "burnished copper"],
    displayOrder: 62,
  },
  {
    shadeName: "Bronze",
    slug: "bronze",
    colorFamily: "Antique Gold & Metallic",
    hexPrimary: "#8E633C",
    isDualTone: false,
    isMetallic: true,
    isMulticolour: false,
    paletteTone: "Metallic",
    aliases: ["antique bronze", "burnished bronze"],
    displayOrder: 63,
  },
  {
    shadeName: "Silver",
    slug: "silver",
    colorFamily: "Antique Gold & Metallic",
    hexPrimary: "#C4C8CE",
    hexSecondary: "#EAECEF",
    isDualTone: false,
    isMetallic: true,
    isMulticolour: false,
    paletteTone: "Metallic",
    aliases: ["chandi", "platinum", "slate silver"],
    displayOrder: 64,
  },

  // Peach & Terracotta
  {
    shadeName: "Peach",
    slug: "peach",
    colorFamily: "Peach & Terracotta",
    hexPrimary: "#EFA78E",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Pastel",
    aliases: ["apricot", "pastel peach", "blush peach"],
    displayOrder: 70,
  },
  {
    shadeName: "Coral",
    slug: "coral",
    colorFamily: "Peach & Terracotta",
    hexPrimary: "#E57A67",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Pastel",
    aliases: ["coral pink", "sunset coral"],
    displayOrder: 71,
  },
  {
    shadeName: "Rust",
    slug: "rust",
    colorFamily: "Peach & Terracotta",
    hexPrimary: "#A94B2D",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Earthy",
    aliases: ["rust orange", "gerua"],
    displayOrder: 72,
  },
  {
    shadeName: "Terracotta",
    slug: "terracotta",
    colorFamily: "Peach & Terracotta",
    hexPrimary: "#B65A3D",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Earthy",
    aliases: ["earthy clay", "sienna"],
    displayOrder: 73,
  },
  {
    shadeName: "Burnt Orange",
    slug: "burnt-orange",
    colorFamily: "Peach & Terracotta",
    hexPrimary: "#B34B22",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Earthy",
    aliases: ["sindoori orange", "tangerine rust"],
    displayOrder: 74,
  },
  {
    shadeName: "Haldi Ochre",
    slug: "haldi-ochre",
    colorFamily: "Peach & Terracotta",
    hexPrimary: "#D99B26",
    isDualTone: false,
    isMetallic: false,
    isMulticolour: false,
    paletteTone: "Earthy",
    aliases: ["yellow", "haldi yellow", "mustard", "marigold", "turmeric"],
    displayOrder: 75,
  },

  // Multicolour & Ombre
  {
    shadeName: "Multicolour",
    slug: "multicolour",
    colorFamily: "Multicolour & Ombre",
    hexPrimary: "#9E1B24",
    hexSecondary: "#196146",
    isDualTone: true,
    isMetallic: false,
    isMulticolour: true,
    paletteTone: "Jewel-Tone",
    aliases: ["multicolor", "navratna", "multi-colour", "rainbow"],
    displayOrder: 80,
  },
  {
    shadeName: "Sunset Ombré",
    slug: "sunset-ombre",
    colorFamily: "Multicolour & Ombre",
    hexPrimary: "#D87A8A",
    hexSecondary: "#E7D4B5",
    isDualTone: true,
    isMetallic: false,
    isMulticolour: true,
    paletteTone: "Pastel",
    aliases: ["ombre", "ombré", "shaded ombre"],
    displayOrder: 81,
  },
  {
    shadeName: "Bandhani Crimson & Mustard",
    slug: "bandhani-crimson-mustard",
    colorFamily: "Multicolour & Ombre",
    hexPrimary: "#B21F28",
    hexSecondary: "#D99B26",
    isDualTone: true,
    isMetallic: false,
    isMulticolour: true,
    paletteTone: "Jewel-Tone",
    aliases: ["dual-tone", "crimson mustard", "red yellow bandhani"],
    displayOrder: 82,
  },
];

export const BRIDAL_FABRICS = [
  "Silk",
  "Raw Silk",
  "Banarasi Silk",
  "Katan Silk",
  "Pure Silk",
  "Velvet",
  "Organza",
  "Georgette",
  "Chiffon",
  "Net",
  "Satin",
  "Brocade",
  "Tissue Silk",
  "Cotton Silk",
  "Chanderi Silk",
  "Kanjivaram Silk",
  "Mulberry Silk",
  "Crepe Silk",
] as const;

export const BRIDAL_EMBROIDERY_TECHNIQUES = [
  "Zardozi",
  "Zari",
  "Gota Patti",
  "Chikankari",
  "Aari",
  "Dabka",
  "Kundan",
  "Mirror Work",
  "Sequins",
  "Pearls",
  "Resham",
  "Cutdana",
  "Threadwork",
  "Stonework",
  "Hand Embroidery",
  "Kadhua",
  "Meenakari",
  "Bandhani",
  "Nakshi",
] as const;

export const BRIDAL_OCCASIONS = [
  "Wedding",
  "Engagement",
  "Reception",
  "Mehendi",
  "Haldi",
  "Sangeet",
  "Cocktail",
  "Festive Wear",
  "Destination Wedding",
  "Trousseau",
] as const;

export const BRIDAL_STYLES = [
  "Traditional",
  "Contemporary",
  "Royal",
  "Regal",
  "Minimalist",
  "Vintage",
  "Mughal-Inspired",
  "Heritage",
  "Indo-Western",
] as const;

export const BRIDAL_MOTIFS = [
  "Floral",
  "Paisley",
  "Geometric",
  "Traditional",
  "Architectural",
  "Peacock",
  "Booti",
  "Jaal",
  "Scalloped",
] as const;

export const BRIDAL_EMBELLISHMENT_LEVELS = [
  "Heavy",
  "Medium",
  "Lightweight",
] as const;

export interface BridalSynonymSeedEntry {
  groupKey: string;
  label: string;
  terms: string[];
  ruleType: "EQUIVALENT" | "RELATED_WEIGHTED";
  boostWeight: number;
  notes: string;
}

export const DEFAULT_BRIDAL_SYNONYM_RULES: BridalSynonymSeedEntry[] = [
  {
    groupKey: "garment-lehenga",
    label: "Lehenga Variations",
    terms: ["lehenga", "lehnga", "lehanga", "lengha", "ghagra"],
    ruleType: "EQUIVALENT",
    boostWeight: 1.0,
    notes: "Common spelling variations across Indian bridal searches",
  },
  {
    groupKey: "garment-dupatta",
    label: "Dupatta / Odhni / Chunni",
    terms: ["dupatta", "dupata", "odhni", "chunni", "veil"],
    ruleType: "EQUIVALENT",
    boostWeight: 1.0,
    notes: "Bridal veil and drape terminology",
  },
  {
    groupKey: "garment-saree",
    label: "Saree / Sari",
    terms: ["saree", "sari"],
    ruleType: "EQUIVALENT",
    boostWeight: 1.0,
    notes: "Saree spelling equivalence",
  },
  {
    groupKey: "craft-zari",
    label: "Zari / Jari & Zardozi",
    terms: ["zari", "jari"],
    ruleType: "EQUIVALENT",
    boostWeight: 1.0,
    notes: "Phonetic transliteration of zari",
  },
  {
    groupKey: "craft-zardozi",
    label: "Zardozi Variations",
    terms: ["zardozi", "zardosi", "jardosi", "karchobi"],
    ruleType: "EQUIVALENT",
    boostWeight: 1.0,
    notes: "Phonetic zardozi spellings",
  },
  {
    groupKey: "occasion-bridal-wedding",
    label: "Bridal & Wedding Wear",
    terms: ["bridal", "wedding wear", "wedding", "dulhan"],
    ruleType: "EQUIVALENT",
    boostWeight: 1.0,
    notes: "Bridal and wedding intent equivalence",
  },
  {
    groupKey: "weave-banarasi",
    label: "Banarasi Transliterations",
    terms: ["banarasi", "banarsi", "varanasi silk"],
    ruleType: "EQUIVALENT",
    boostWeight: 1.0,
    notes: "Banarasi weave spellings",
  },
  {
    groupKey: "weave-kanjivaram",
    label: "Kanjivaram Transliterations",
    terms: ["kanjivaram", "kanjeevaram", "kanchipuram"],
    ruleType: "EQUIVALENT",
    boostWeight: 1.0,
    notes: "Kanjivaram regional spelling equivalence",
  },
  {
    groupKey: "craft-gota",
    label: "Gota Patti Spellings",
    terms: ["gota patti", "gotapatti", "gotta patti"],
    ruleType: "EQUIVALENT",
    boostWeight: 1.0,
    notes: "Gota patti craft spelling variations",
  },
  {
    groupKey: "occasion-mehendi",
    label: "Mehendi / Mehndi",
    terms: ["mehendi", "mehndi", "henna"],
    ruleType: "EQUIVALENT",
    boostWeight: 1.0,
    notes: "Mehendi occasion variations",
  },
  {
    groupKey: "shade-cluster-ivory",
    label: "Related Warm Whites & Ivory",
    terms: ["ivory", "off-white", "cream", "champagne", "pearl"],
    ruleType: "RELATED_WEIGHTED",
    boostWeight: 0.65,
    notes: "Related light bridal shades; weighted below exact shade match",
  },
  {
    groupKey: "shade-cluster-maroon",
    label: "Related Deep Reds & Maroon",
    terms: ["maroon", "burgundy", "wine", "crimson", "ruby", "scarlet"],
    ruleType: "RELATED_WEIGHTED",
    boostWeight: 0.68,
    notes: "Related deep red shades; weighted so exact maroon beats burgundy/crimson",
  },
  {
    groupKey: "shade-cluster-pink",
    label: "Related Rose & Blush Pinks",
    terms: ["rose pink", "blush", "dusty rose", "rani pink", "fuchsia"],
    ruleType: "RELATED_WEIGHTED",
    boostWeight: 0.65,
    notes: "Related pink palette shades",
  },
  {
    groupKey: "shade-cluster-green",
    label: "Related Greens & Foliage",
    terms: ["emerald", "sage", "olive", "mint", "pistachio"],
    ruleType: "RELATED_WEIGHTED",
    boostWeight: 0.64,
    notes: "Related green shades",
  },
  {
    groupKey: "shade-cluster-metallic",
    label: "Related Metallic Finishes",
    terms: ["antique gold", "rose gold", "bronze", "copper", "silver"],
    ruleType: "RELATED_WEIGHTED",
    boostWeight: 0.62,
    notes: "Related metallic bridal tones",
  },
];

export function resolveColorDefinition(rawColorName?: string | null): BridalColorSeedEntry {
  const normalized = (rawColorName ?? "").trim().toLowerCase();
  if (!normalized) {
    return BRIDAL_COLOR_TAXONOMY[0]!;
  }

  for (const def of BRIDAL_COLOR_TAXONOMY) {
    if (
      def.shadeName.toLowerCase() === normalized ||
      def.slug === normalized ||
      def.aliases.some((alias) => alias.toLowerCase() === normalized)
    ) {
      return def;
    }
  }

  for (const def of BRIDAL_COLOR_TAXONOMY) {
    if (
      normalized.includes(def.shadeName.toLowerCase()) ||
      def.aliases.some((alias) => normalized.includes(alias.toLowerCase()))
    ) {
      return def;
    }
  }

  // Fallback mapping by broad colour keyword
  if (normalized.includes("red") || normalized.includes("crimson") || normalized.includes("maroon") || normalized.includes("sindoor") || normalized.includes("ruby") || normalized.includes("wine") || normalized.includes("burgundy")) {
    return BRIDAL_COLOR_TAXONOMY.find((d) => d.slug === "crimson")!;
  }
  if (normalized.includes("pink") || normalized.includes("rose") || normalized.includes("blush") || normalized.includes("rani") || normalized.includes("fuchsia")) {
    return BRIDAL_COLOR_TAXONOMY.find((d) => d.slug === "rose-pink")!;
  }
  if (normalized.includes("ivory") || normalized.includes("pearl") || normalized.includes("champagne") || normalized.includes("cream") || normalized.includes("white")) {
    return BRIDAL_COLOR_TAXONOMY.find((d) => d.slug === "ivory")!;
  }
  if (normalized.includes("emerald") || normalized.includes("green") || normalized.includes("sage") || normalized.includes("olive") || normalized.includes("mint") || normalized.includes("pista")) {
    return BRIDAL_COLOR_TAXONOMY.find((d) => d.slug === "emerald")!;
  }
  if (normalized.includes("blue") || normalized.includes("indigo") || normalized.includes("navy") || normalized.includes("teal") || normalized.includes("turquoise")) {
    return BRIDAL_COLOR_TAXONOMY.find((d) => d.slug === "royal-blue")!;
  }
  if (normalized.includes("lavender") || normalized.includes("lilac") || normalized.includes("mauve") || normalized.includes("plum") || normalized.includes("purple")) {
    return BRIDAL_COLOR_TAXONOMY.find((d) => d.slug === "plum")!;
  }
  if (normalized.includes("peach") || normalized.includes("coral") || normalized.includes("rust") || normalized.includes("terracotta") || normalized.includes("orange") || normalized.includes("yellow") || normalized.includes("haldi") || normalized.includes("mustard")) {
    return BRIDAL_COLOR_TAXONOMY.find((d) => d.slug === "peach")!;
  }
  if (normalized.includes("gold") || normalized.includes("silver") || normalized.includes("copper") || normalized.includes("bronze")) {
    return BRIDAL_COLOR_TAXONOMY.find((d) => d.slug === "antique-gold")!;
  }

  return BRIDAL_COLOR_TAXONOMY.find((d) => d.slug === "multicolour")!;
}
