export interface SeedCategoryDef {
  name: string;
  slug: string;
  code: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  seoTitle: string;
  seoDescription: string;
}

export interface SeedCollectionDef {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  isFeatured: boolean;
  displayOrder: number;
  seoTitle: string;
  seoDescription: string;
}

export interface SeedProductSpec {
  slug: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  basePricePaise: number;
  originalPricePaise: number | null;
  categorySlug: string;
  collectionSlugs: string[];
  isFeatured: boolean;
  isNewArrival: boolean;
  createdAt: Date;
  attributes: {
    Color: string;
    Fabric: string;
    Craft: string;
  };
  primaryColorFamily: string;
  primaryShade: string;
  primaryColorHex: string;
  secondaryShade: string | null;
  secondaryColorHex: string | null;
  metallicAccent: string | null;
  isDualTone: boolean;
  isMulticolour: boolean;
  paletteTone: string;
  fabrics: string[];
  embroideryTechniques: string[];
  occasions: string[];
  styles: string[];
  motifs: string[];
  embellishmentLevel: "Heavy" | "Medium" | "Lightweight";
  silhouette: string;
  neckline: string | null;
  sleeveStyle: string | null;
  borderStyle: string | null;
  customizationAvailable: boolean;
  searchPopularityScore: number;
  specifications: Record<string, string>;
  images: Array<{
    cloudinaryPublicId: string;
    secureUrl: string;
    width: number;
    height: number;
    format: string;
    fileSizeBytes: number;
    altText: string;
    displayOrder: number;
    isPrimary: boolean;
  }>;
  modelUrl: string | null;
  variants: Array<{
    sku: string;
    name: string;
    attributes: {
      Color: string;
      Size: string;
      imageUrl: string;
    };
    priceOverridePaise: number | null;
    displayOrder: number;
  }>;
}

interface MediaAsset {
  secureUrl: string;
  width: number;
  height: number;
  format: string;
  fileSizeBytes: number;
}

// Curated real boutique photography & showcase videos hosted on Yashi Bridal's Cloudinary CDN.
const CLOUD_MEDIA = {
  // Structured lehengas, embroidered cholis & skirts
  p24_champagneZardozi: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491055/WhatsApp_Image_2026-12-28_at_23.02.24.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 312000,
  },
  p24_1_goldResham: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491054/WhatsApp_Image_2026-12-28_at_23.02.24_1.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 298000,
  },
  p24_2_bronzeDabka: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491054/WhatsApp_Image_2026-12-28_at_23.02.24_2.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 304000,
  },
  p25_bandhaniEmbroidered: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491056/WhatsApp_Image_2026-12-28_at_23.02.25.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 326000,
  },
  p25_2_icePearlSet: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491056/WhatsApp_Image_2026-12-28_at_23.02.25_2.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 289000,
  },
  p26_1_crimsonPeplum: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491056/WhatsApp_Image_2026-12-28_at_23.02.26_1.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 295000,
  },
  p26_2_coralMirrorSet: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491056/WhatsApp_Image_2026-12-28_at_23.02.26_2.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 308000,
  },
  p27_1_ivoryPearlCholi: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491057/WhatsApp_Image_2026-12-28_at_23.02.27_1.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 287000,
  },
  p28_crystalTissueCholi: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491053/WhatsApp_Image_2026-12-28_at_23.02.28.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 315000,
  },
  p29_ochreZardoziSet: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491055/WhatsApp_Image_2026-12-28_at_23.02.29.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 319000,
  },
  p30_emeraldZardoziSet: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491056/WhatsApp_Image_2026-12-28_at_23.02.30.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 311000,
  },

  // Sarees, weaves, brocades, bandhani & organza dupattas
  p22_firoziMirrorDrape: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491054/WhatsApp_Image_2026-12-28_at_23.02.22.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 268000,
  },
  p25_1_maroonZariSaree: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491055/WhatsApp_Image_2026-12-28_at_23.02.25_1.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 294000,
  },
  p25_3_mauveScallopSilk: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491056/WhatsApp_Image_2026-12-28_at_23.02.25_3.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 282000,
  },
  p26_raniPaisleyBanarasi: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491056/WhatsApp_Image_2026-12-28_at_23.02.26.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 324000,
  },
  p27_midnightSequinDrape: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491057/WhatsApp_Image_2026-12-28_at_23.02.27.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 276000,
  },
  p28_1_taupeThreadOrganza: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491053/WhatsApp_Image_2026-12-28_at_23.02.28_1.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 302000,
  },
  p28_2_ivoryPearlDupatta: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491053/WhatsApp_Image_2026-12-28_at_23.02.28_2.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 279000,
  },
  p29_1_meenakariBrocade: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491054/WhatsApp_Image_2026-12-28_at_23.02.29_1.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 334000,
  },
  p29_2_haldiRaniSilk: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491054/WhatsApp_Image_2026-12-28_at_23.02.29_2.jpg",
    width: 1148,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 299000,
  },
  p30_1_slateGotaDupatta: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491055/WhatsApp_Image_2026-12-28_at_23.02.30_1.jpg",
    width: 549,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 158000,
  },
  p30_2_rustBandhaniSaree: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491055/WhatsApp_Image_2026-12-28_at_23.02.30_2.jpg",
    width: 549,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 142000,
  },
  p30_3_indigoPatolaSaree: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491055/WhatsApp_Image_2026-12-28_at_23.02.30_3.jpg",
    width: 549,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 164000,
  },
  p31_saffronZariSaree: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491057/WhatsApp_Image_2026-12-28_at_23.02.31.jpg",
    width: 549,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 166000,
  },
  p31_1_lavenderKadhuaSilk: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491056/WhatsApp_Image_2026-12-28_at_23.02.31_1.jpg",
    width: 549,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 171000,
  },
  p31_2_roseLotusMeenakari: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491056/WhatsApp_Image_2026-12-28_at_23.02.31_2.jpg",
    width: 549,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 169000,
  },
  p32_raniPearlOdhni: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491057/WhatsApp_Image_2026-12-28_at_23.02.32.jpg",
    width: 549,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 175000,
  },
  p32_1_crimsonBandhaniOdhni: {
    secureUrl:
      "https://res.cloudinary.com/kjhesefs/image/upload/v1798491057/WhatsApp_Image_2026-12-28_at_23.02.32_1.jpg",
    width: 549,
    height: 1280,
    format: "jpg",
    fileSizeBytes: 161000,
  },

  // Boutique emblem & storefront hero
  logo: "https://res.cloudinary.com/kjhesefs/image/upload/v1798491054/WhatsApp_Image_2026-12-28_at_23.02.20.jpg",
  hero: "https://res.cloudinary.com/kjhesefs/image/upload/v1798491054/WhatsApp_Image_2026-12-28_at_23.02.21.jpg",

  // Real showcase videos
  videos: [
    "https://res.cloudinary.com/kjhesefs/video/upload/v1798491094/WhatsApp_Video_2026-12-28_at_23.02.20.mp4",
    "https://res.cloudinary.com/kjhesefs/video/upload/v1798491096/WhatsApp_Video_2026-12-28_at_23.02.22.mp4",
    "https://res.cloudinary.com/kjhesefs/video/upload/v1798491100/WhatsApp_Video_2026-12-28_at_23.02.22_1.mp4",
    "https://res.cloudinary.com/kjhesefs/video/upload/v1798491101/WhatsApp_Video_2026-12-28_at_23.02.23.mp4",
    "https://res.cloudinary.com/kjhesefs/video/upload/v1798491100/WhatsApp_Video_2026-12-28_at_23.02.23_1.mp4",
    "https://res.cloudinary.com/kjhesefs/video/upload/v1798491100/WhatsApp_Video_2026-12-28_at_23.02.23_2.mp4",
  ],
} as const;

export const SEED_BRAND_DEFAULTS = {
  logoUrl: CLOUD_MEDIA.logo,
  heroImageUrl: CLOUD_MEDIA.hero,
};

export const SEED_CATEGORIES: SeedCategoryDef[] = [
  {
    name: "Bridal Lehengas",
    slug: "bridal-lehengas",
    code: "BL",
    description:
      "Hand-embroidered ceremonial bridal lehengas featuring antique zardozi, dabka, nakshi, and gota patti work on pure silk and velvet.",
    imageUrl: CLOUD_MEDIA.p24_champagneZardozi.secureUrl,
    displayOrder: 1,
    seoTitle: "Bridal Lehengas | Yashi Bridal Couture",
    seoDescription:
      "Explore handcrafted bridal lehengas in crimson, maroon, emerald, and antique gold zardozi.",
  },
  {
    name: "Banarasi Sarees",
    slug: "banarasi-sarees",
    code: "BS",
    description:
      "Authentic handloom Katan silk, Khaddi georgette, and silk tissue Banarasi sarees woven in Varanasi with kadhua gold zari motifs.",
    imageUrl: CLOUD_MEDIA.p26_raniPaisleyBanarasi.secureUrl,
    displayOrder: 2,
    seoTitle: "Banarasi Silk Sarees | Yashi Bridal",
    seoDescription:
      "Discover heirloom Katan silk and kadhua gold zari Banarasi sarees curated for bridal trousseaus.",
  },
  {
    name: "Reception Gowns",
    slug: "reception-gowns",
    code: "RG",
    description:
      "Sculpted Indo-western couture gowns featuring hand-beaded bodices, crystalline cape sleeves, and sweeping organza skirts.",
    imageUrl: CLOUD_MEDIA.p25_2_icePearlSet.secureUrl,
    displayOrder: 3,
    seoTitle: "Reception Couture Gowns | Yashi Bridal",
    seoDescription:
      "Bespoke evening reception gowns in silk tulle, raw silk, and celestial pearl embellishments.",
  },
  {
    name: "Trousseau Anarkalis",
    slug: "trousseau-anarkalis",
    code: "TA",
    description:
      "Floor-length kalidar anarkalis, chikankari ensembles, and floor-sweeping pre-wedding silhouettes crafted for effortless grace.",
    imageUrl: CLOUD_MEDIA.p27_1_ivoryPearlCholi.secureUrl,
    displayOrder: 4,
    seoTitle: "Trousseau Anarkalis | Yashi Bridal",
    seoDescription:
      "Shop hand-worked Lucknowi chikankari and zardozi trousseau anarkalis made to measure.",
  },
  {
    name: "Heritage Dupattas",
    slug: "heritage-dupattas",
    code: "HD",
    description:
      "Second bridal veils, scalloped silk organza odhnis, and handwoven Banarasi dupattas finished with traditional kiran borders.",
    imageUrl: CLOUD_MEDIA.p28_2_ivoryPearlDupatta.secureUrl,
    displayOrder: 5,
    seoTitle: "Heritage Bridal Dupattas & Veils | Yashi Bridal",
    seoDescription:
      "Complement your bridal ensemble with hand-scalloped organza veils and zari Banarasi odhnis.",
  },
  {
    name: "Silk Sharara Sets",
    slug: "silk-sharara-sets",
    code: "SS",
    description:
      "Flared heirloom silk gharara and sharara ensembles paired with short zardozi kurtis and lightweight organza dupattas.",
    imageUrl: CLOUD_MEDIA.p26_1_crimsonPeplum.secureUrl,
    displayOrder: 6,
    seoTitle: "Silk Sharara & Gharara Sets | Yashi Bridal",
    seoDescription:
      "Handcrafted silk sharara suits for nikah, mehendi, and festive bridal celebrations.",
  },
  {
    name: "Indo-Western Drapes",
    slug: "indo-western-drapes",
    code: "IW",
    description:
      "Pre-stitched cocktail saree drapes, belted cape sets, and contemporary shimmer ensembles designed for sangeet and cocktail nights.",
    imageUrl: CLOUD_MEDIA.p25_3_mauveScallopSilk.secureUrl,
    displayOrder: 7,
    seoTitle: "Indo-Western Saree Drapes | Yashi Bridal",
    seoDescription:
      "Effortless draped couture sarees and embellished jacket silhouettes for modern receptions.",
  },
  {
    name: "Sangeet & Mehendi Lehengas",
    slug: "sangeet-lehengas",
    code: "SL",
    description:
      "Luminous mirrorwork, resham, and bandhani lehengas in sunlit marigold, emerald, rani, and aqua tones built for joyful movement.",
    imageUrl: CLOUD_MEDIA.p30_emeraldZardoziSet.secureUrl,
    displayOrder: 8,
    seoTitle: "Sangeet & Mehendi Lehengas | Yashi Bridal",
    seoDescription:
      "Vibrant lighter-weight bridal lehengas for haldi, mehendi, and musical sangeet evenings.",
  },
  {
    name: "Kanjivaram & Patola Sarees",
    slug: "kanjivaram-sarees",
    code: "KP",
    description:
      "Pure mulberry silk Kanjivaram temple weaves and Rajkot double-ikat Patola inspired silk drapes selected for auspicious wedding rituals.",
    imageUrl: CLOUD_MEDIA.p29_1_meenakariBrocade.secureUrl,
    displayOrder: 9,
    seoTitle: "Kanjivaram & Patola Silk Sarees | Yashi Bridal",
    seoDescription:
      "Ritual-grade pure silk Kanjivaram and Patola weaves with antique korvai borders.",
  },
  {
    name: "Bridal Blouses & Capes",
    slug: "bridal-blouses-capes",
    code: "BC",
    description:
      "Architectural hand-embroidered sweetheart cholis, sheer tulle bridal capes, and bespoke embroidered jacket overlays.",
    imageUrl: CLOUD_MEDIA.p28_crystalTissueCholi.secureUrl,
    displayOrder: 10,
    seoTitle: "Bespoke Bridal Blouses & Capes | Yashi Bridal",
    seoDescription:
      "Custom-tailored heavy zardozi bridal blouses and scalloped couture capes.",
  },
];

export const SEED_COLLECTIONS: SeedCollectionDef[] = [
  {
    name: "Royal Zardozi 2026",
    slug: "royal-zardozi-2026",
    description:
      "Regal crimson, maroon, and antique gold bridal ensembles crafted over 400 artisan hours in Jaipur.",
    imageUrl: CLOUD_MEDIA.p24_champagneZardozi.secureUrl,
    isFeatured: true,
    displayOrder: 1,
    seoTitle: "Royal Zardozi 2026 | Yashi Bridal",
    seoDescription:
      "Explore our flagship 2026 bridal collection of zardozi lehengas and ceremonial veils.",
  },
  {
    name: "Heritage Silk Edit",
    slug: "heritage-silk-edit",
    description:
      "Heirloom Katan silk sarees and Kanjivaram weaves curated for sacred pheras and bridal trunks.",
    imageUrl: CLOUD_MEDIA.p26_raniPaisleyBanarasi.secureUrl,
    isFeatured: true,
    displayOrder: 2,
    seoTitle: "Heritage Silk Edit | Yashi Bridal",
    seoDescription:
      "Pure handloom Katan Banarasi and Kanjivaram weaves for bridal trousseaus.",
  },
  {
    name: "Mehendi & Sangeet Hues",
    slug: "mehendi-sangeet-hues",
    description:
      "Luminous emerald, marigold, champagne, and ivory silhouettes designed for pre-wedding celebrations.",
    imageUrl: CLOUD_MEDIA.p30_emeraldZardoziSet.secureUrl,
    isFeatured: true,
    displayOrder: 3,
    seoTitle: "Mehendi & Sangeet Hues | Yashi Bridal",
    seoDescription:
      "Joyful mirrorwork, gota patti, and silk lehengas for haldi, mehendi, and sangeet.",
  },
  {
    name: "Banarasi Bridal Trousseau",
    slug: "banarasi-bridal-trousseau",
    description:
      "Signature Varanasi katan silks, organza brocades, and wedding-gifting sarees of enduring provenance.",
    imageUrl: CLOUD_MEDIA.p31_2_roseLotusMeenakari.secureUrl,
    isFeatured: true,
    displayOrder: 4,
    seoTitle: "Banarasi Bridal Trousseau | Yashi Bridal",
    seoDescription:
      "Finely woven kadhua gold and meenakari Banarasi sarees curated for bridal gifting.",
  },
  {
    name: "Nizam Pearl & Zari Edit",
    slug: "nizam-pearl-zari-edit",
    description:
      "Heirloom velvet, sharara, and raw-silk silhouettes adorned with pearl, dabka, and gota detailing.",
    imageUrl: CLOUD_MEDIA.p27_1_ivoryPearlCholi.secureUrl,
    isFeatured: true,
    displayOrder: 5,
    seoTitle: "Nizam Pearl & Zari Edit | Yashi Bridal",
    seoDescription:
      "Pearl-embroidered sharara sets, kalidar anarkalis, and regal wedding attire.",
  },
  {
    name: "Twilight Reception Edit",
    slug: "twilight-reception-edit",
    description:
      "Sculpted champagne gowns, midnight shimmer drapes, and crystalline capes built for evening glamour.",
    imageUrl: CLOUD_MEDIA.p25_2_icePearlSet.secureUrl,
    isFeatured: true,
    displayOrder: 6,
    seoTitle: "Twilight Reception Edit | Yashi Bridal",
    seoDescription:
      "Cocktail drapes, reception couture gowns, and embellished cape separates.",
  },
];

const CATEGORY_POOLS: Record<string, MediaAsset[]> = {
  "bridal-lehengas": [
    CLOUD_MEDIA.p24_champagneZardozi,
    CLOUD_MEDIA.p24_1_goldResham,
    CLOUD_MEDIA.p24_2_bronzeDabka,
    CLOUD_MEDIA.p30_emeraldZardoziSet,
    CLOUD_MEDIA.p29_ochreZardoziSet,
    CLOUD_MEDIA.p25_bandhaniEmbroidered,
    CLOUD_MEDIA.p26_2_coralMirrorSet,
    CLOUD_MEDIA.p26_1_crimsonPeplum,
    CLOUD_MEDIA.p28_crystalTissueCholi,
    CLOUD_MEDIA.p27_1_ivoryPearlCholi,
  ],
  "banarasi-sarees": [
    CLOUD_MEDIA.p26_raniPaisleyBanarasi,
    CLOUD_MEDIA.p31_2_roseLotusMeenakari,
    CLOUD_MEDIA.p29_1_meenakariBrocade,
    CLOUD_MEDIA.p25_1_maroonZariSaree,
    CLOUD_MEDIA.p31_saffronZariSaree,
    CLOUD_MEDIA.p31_1_lavenderKadhuaSilk,
    CLOUD_MEDIA.p30_2_rustBandhaniSaree,
    CLOUD_MEDIA.p29_2_haldiRaniSilk,
    CLOUD_MEDIA.p30_3_indigoPatolaSaree,
    CLOUD_MEDIA.p28_1_taupeThreadOrganza,
  ],
  "reception-gowns": [
    CLOUD_MEDIA.p25_2_icePearlSet,
    CLOUD_MEDIA.p28_crystalTissueCholi,
    CLOUD_MEDIA.p25_3_mauveScallopSilk,
    CLOUD_MEDIA.p27_midnightSequinDrape,
    CLOUD_MEDIA.p27_1_ivoryPearlCholi,
    CLOUD_MEDIA.p24_champagneZardozi,
    CLOUD_MEDIA.p24_2_bronzeDabka,
    CLOUD_MEDIA.p28_1_taupeThreadOrganza,
    CLOUD_MEDIA.p26_1_crimsonPeplum,
    CLOUD_MEDIA.p22_firoziMirrorDrape,
  ],
  "trousseau-anarkalis": [
    CLOUD_MEDIA.p27_1_ivoryPearlCholi,
    CLOUD_MEDIA.p24_1_goldResham,
    CLOUD_MEDIA.p28_2_ivoryPearlDupatta,
    CLOUD_MEDIA.p29_ochreZardoziSet,
    CLOUD_MEDIA.p25_2_icePearlSet,
    CLOUD_MEDIA.p26_2_coralMirrorSet,
    CLOUD_MEDIA.p30_emeraldZardoziSet,
    CLOUD_MEDIA.p24_champagneZardozi,
    CLOUD_MEDIA.p25_3_mauveScallopSilk,
    CLOUD_MEDIA.p28_crystalTissueCholi,
  ],
  "heritage-dupattas": [
    CLOUD_MEDIA.p28_2_ivoryPearlDupatta,
    CLOUD_MEDIA.p32_raniPearlOdhni,
    CLOUD_MEDIA.p32_1_crimsonBandhaniOdhni,
    CLOUD_MEDIA.p30_1_slateGotaDupatta,
    CLOUD_MEDIA.p25_3_mauveScallopSilk,
    CLOUD_MEDIA.p22_firoziMirrorDrape,
    CLOUD_MEDIA.p31_saffronZariSaree,
    CLOUD_MEDIA.p30_2_rustBandhaniSaree,
    CLOUD_MEDIA.p31_2_roseLotusMeenakari,
    CLOUD_MEDIA.p29_2_haldiRaniSilk,
  ],
  "silk-sharara-sets": [
    CLOUD_MEDIA.p26_1_crimsonPeplum,
    CLOUD_MEDIA.p25_bandhaniEmbroidered,
    CLOUD_MEDIA.p24_2_bronzeDabka,
    CLOUD_MEDIA.p29_ochreZardoziSet,
    CLOUD_MEDIA.p30_emeraldZardoziSet,
    CLOUD_MEDIA.p26_2_coralMirrorSet,
    CLOUD_MEDIA.p24_1_goldResham,
    CLOUD_MEDIA.p27_1_ivoryPearlCholi,
    CLOUD_MEDIA.p25_2_icePearlSet,
    CLOUD_MEDIA.p28_crystalTissueCholi,
  ],
  "indo-western-drapes": [
    CLOUD_MEDIA.p25_3_mauveScallopSilk,
    CLOUD_MEDIA.p27_midnightSequinDrape,
    CLOUD_MEDIA.p22_firoziMirrorDrape,
    CLOUD_MEDIA.p28_1_taupeThreadOrganza,
    CLOUD_MEDIA.p25_2_icePearlSet,
    CLOUD_MEDIA.p28_crystalTissueCholi,
    CLOUD_MEDIA.p30_1_slateGotaDupatta,
    CLOUD_MEDIA.p31_1_lavenderKadhuaSilk,
    CLOUD_MEDIA.p24_champagneZardozi,
    CLOUD_MEDIA.p26_1_crimsonPeplum,
  ],
  "sangeet-lehengas": [
    CLOUD_MEDIA.p30_emeraldZardoziSet,
    CLOUD_MEDIA.p26_2_coralMirrorSet,
    CLOUD_MEDIA.p25_bandhaniEmbroidered,
    CLOUD_MEDIA.p22_firoziMirrorDrape,
    CLOUD_MEDIA.p29_2_haldiRaniSilk,
    CLOUD_MEDIA.p29_ochreZardoziSet,
    CLOUD_MEDIA.p24_1_goldResham,
    CLOUD_MEDIA.p32_raniPearlOdhni,
    CLOUD_MEDIA.p27_midnightSequinDrape,
    CLOUD_MEDIA.p25_3_mauveScallopSilk,
  ],
  "kanjivaram-sarees": [
    CLOUD_MEDIA.p29_1_meenakariBrocade,
    CLOUD_MEDIA.p30_3_indigoPatolaSaree,
    CLOUD_MEDIA.p30_2_rustBandhaniSaree,
    CLOUD_MEDIA.p29_2_haldiRaniSilk,
    CLOUD_MEDIA.p25_1_maroonZariSaree,
    CLOUD_MEDIA.p31_saffronZariSaree,
    CLOUD_MEDIA.p31_1_lavenderKadhuaSilk,
    CLOUD_MEDIA.p26_raniPaisleyBanarasi,
    CLOUD_MEDIA.p31_2_roseLotusMeenakari,
    CLOUD_MEDIA.p32_1_crimsonBandhaniOdhni,
  ],
  "bridal-blouses-capes": [
    CLOUD_MEDIA.p28_crystalTissueCholi,
    CLOUD_MEDIA.p27_1_ivoryPearlCholi,
    CLOUD_MEDIA.p24_champagneZardozi,
    CLOUD_MEDIA.p26_1_crimsonPeplum,
    CLOUD_MEDIA.p24_2_bronzeDabka,
    CLOUD_MEDIA.p25_2_icePearlSet,
    CLOUD_MEDIA.p30_emeraldZardoziSet,
    CLOUD_MEDIA.p24_1_goldResham,
    CLOUD_MEDIA.p29_ochreZardoziSet,
    CLOUD_MEDIA.p25_bandhaniEmbroidered,
  ],
};

interface CategorySeedItem {
  slug: string;
  name: string;
  color: string;
  altColor: string;
  fabric: string;
  craft: string;
  priceINR: number;
  cols: string[];
  hook: string;
}

const CATALOG_BLUEPRINT: Record<string, CategorySeedItem[]> = {
  "bridal-lehengas": [
    {
      slug: "maharani-crimson-zardozi-lehenga",
      name: "Maharani Crimson Zardozi Lehenga",
      color: "Crimson",
      altColor: "Deep Maroon",
      fabric: "Pure Raw Silk",
      craft: "Hand Zardozi",
      priceINR: 145000,
      cols: ["royal-zardozi-2026"],
      hook: "24-kali architectural zardozi in antique gold dabka, nakshi, and seed pearls with dual bridal veils.",
    },
    {
      slug: "mehr-emerald-velvet-lehenga",
      name: "Mehr Emerald Micro-Velvet Lehenga",
      color: "Emerald",
      altColor: "Peacock Green",
      fabric: "Silk Velvet",
      craft: "Marodi & Gota",
      priceINR: 112000,
      cols: ["mehendi-sangeet-hues", "nizam-pearl-zari-edit"],
      hook: "Jewel-toned micro-velvet flared lehenga embroidered with heritage gold marodi and hand-beaten gota.",
    },
    {
      slug: "suryakiran-antique-gold-lehenga",
      name: "Suryakiran Antique Gold Bridal Lehenga",
      color: "Champagne Gold",
      altColor: "Antique Ochre",
      fabric: "Tissue Raw Silk",
      craft: "Dabka Zardozi",
      priceINR: 168000,
      cols: ["royal-zardozi-2026", "nizam-pearl-zari-edit"],
      hook: "Handwoven zari tissue panels finished with jaal zardozi, scalloped kiran hems, and velvet border trim.",
    },
    {
      slug: "rajnandini-sindoor-velvet-lehenga",
      name: "Rajnandini Sindoor Velvet Bridal Lehenga",
      color: "Vermilion Red",
      altColor: "Sindoori Crimson",
      fabric: "Pure Silk Velvet",
      craft: "Mukaish & Zardozi",
      priceINR: 158000,
      cols: ["royal-zardozi-2026"],
      hook: "Ceremonial vermilion silk velvet featuring architectural jharokha motifs and double organza veil.",
    },
    {
      slug: "chandni-rose-pearl-lehenga",
      name: "Chandni Rose Dust Pearl Lehenga",
      color: "Dusty Rose",
      altColor: "Blush Mauve",
      fabric: "Chanderi Silk",
      craft: "Pearl & Resham",
      priceINR: 96000,
      cols: ["nizam-pearl-zari-edit"],
      hook: "Soft blush-rose Chanderi panels adorned with miniature French knots, resham florals, and pearl tassels.",
    },
    {
      slug: "devika-marigold-haldi-lehenga",
      name: "Devika Marigold Chanderi Lehenga",
      color: "Marigold",
      altColor: "Saffron Yellow",
      fabric: "Chanderi Silk",
      craft: "Mirror & Gota",
      priceINR: 78000,
      cols: ["mehendi-sangeet-hues"],
      hook: "Radiant marigold handloom Chanderi skirt with Pichwai-inspired border detailing and gota choli.",
    },
    {
      slug: "ambika-rust-bandhej-bridal-lehenga",
      name: "Ambika Rust Bandhej Bridal Lehenga",
      color: "Rust Terracotta",
      altColor: "Burnt Sienna",
      fabric: "Gajji Silk",
      craft: "Bandhani & Gota",
      priceINR: 124000,
      cols: ["heritage-silk-edit", "royal-zardozi-2026"],
      hook: "Authentic Kutch rai bandhej on lustrous Gajji silk framed in Jaipur gota patti and kasab borders.",
    },
    {
      slug: "tara-ivory-sheeshmahal-lehenga",
      name: "Tara Ivory Sheeshmahal Bridal Lehenga",
      color: "Ivory",
      altColor: "Pearl Cream",
      fabric: "Organza Silk",
      craft: "Mirror & Cutdana",
      priceINR: 134000,
      cols: ["nizam-pearl-zari-edit", "twilight-reception-edit"],
      hook: "Hand-cut abhla mirror geometry across 20 crisp ivory silk organza kalis with tonal resham vines.",
    },
    {
      slug: "vasundhara-wine-maroon-lehenga",
      name: "Vasundhara Deep Wine Zardozi Lehenga",
      color: "Deep Maroon",
      altColor: "Burgundy",
      fabric: "Pure Raw Silk",
      craft: "Nakshi & Pitta",
      priceINR: 185000,
      cols: ["royal-zardozi-2026"],
      hook: "Signature phera lehenga in deep mulberry wine worked over 520 artisan hours with antique pitta gold.",
    },
    {
      slug: "indira-bronze-kundan-lehenga",
      name: "Indira Bronze Kundan Bridal Lehenga",
      color: "Antique Bronze",
      altColor: "Espresso Gold",
      fabric: "Silk Tissue",
      craft: "Kundan & Zardozi",
      priceINR: 149000,
      cols: ["royal-zardozi-2026", "twilight-reception-edit"],
      hook: "Burnished bronze silk tissue illuminated with kundan stones, antique zari cords, and hand-embroidered potli.",
    },
  ],
  "banarasi-sarees": [
    {
      slug: "kashi-gold-banarasi-katan-saree",
      name: "Kashi Gold Banarasi Katan Saree",
      color: "Vermilion Gold",
      altColor: "Rani Pink",
      fabric: "Katan Silk",
      craft: "Kadhua Handloom",
      priceINR: 54500,
      cols: ["heritage-silk-edit", "banarasi-bridal-trousseau"],
      hook: "Varanasi pit-loom woven Katan mulberry silk featuring Shikargah jaal motifs and antique gold pallu.",
    },
    {
      slug: "padmavati-rose-tissue-banarasi-saree",
      name: "Padmavati Rose Tissue Banarasi Saree",
      color: "Rose Gold",
      altColor: "blush Peach",
      fabric: "Silk Tissue",
      craft: "Meenakari Brocade",
      priceINR: 62000,
      cols: ["heritage-silk-edit", "banarasi-bridal-trousseau"],
      hook: "Featherlight rose-gold silk tissue embellished with pastel lotus meenakari weaves and heirloom zari.",
    },
    {
      slug: "vrinda-rani-shikargah-banarasi-saree",
      name: "Vrinda Rani Shikargah Banarasi Saree",
      color: "Rani Pink",
      altColor: "Magenta Rose",
      fabric: "Katan Silk",
      craft: "Ektara Kadhua",
      priceINR: 68500,
      cols: ["banarasi-bridal-trousseau", "royal-zardozi-2026"],
      hook: "Handwoven bridal rani magenta Katan drape showcasing traditional floral paisleys in tested zari.",
    },
    {
      slug: "mrinalini-crimson-jangla-saree",
      name: "Mrinalini Crimson Jangla Banarasi Saree",
      color: "Crimson",
      altColor: "Scarlet Red",
      fabric: "Katan Silk",
      craft: "Jangla Brocade",
      priceINR: 74000,
      cols: ["heritage-silk-edit", "banarasi-bridal-trousseau"],
      hook: "Dense all-over floral jangla tapestry woven across pure crimson mulberry silk for wedding ceremonies.",
    },
    {
      slug: "kalavati-kesar-butidar-banarasi-saree",
      name: "Kalavati Kesar Butidar Banarasi Saree",
      color: "Saffron Gold",
      altColor: "Haldi Yellow",
      fabric: "Katan Silk",
      craft: "Kadhua Zari",
      priceINR: 49500,
      cols: ["banarasi-bridal-trousseau", "mehendi-sangeet-hues"],
      hook: "Saffron yellow pure silk weave dotted with silver-gold ashrafi butis and a broad kadhua border.",
    },
    {
      slug: "narmada-mauve-khaddi-georgette-saree",
      name: "Narmada Mauve Khaddi Banarasi Saree",
      color: "Lavender Mauve",
      altColor: "Lilac Gold",
      fabric: "Khaddi Georgette",
      craft: "Rangkat Handloom",
      priceINR: 58000,
      cols: ["banarasi-bridal-trousseau"],
      hook: "Supple handloom Khaddi georgette in smoky lavender finished with antique gold shikara borders.",
    },
    {
      slug: "gauri-haldi-rani-dual-banarasi-saree",
      name: "Gauri Haldi & Rani Dual-Tone Saree",
      color: "Mustard Rani",
      altColor: "Turmeric Crimson",
      fabric: "Katan Silk",
      craft: "Paithani Meenakari",
      priceINR: 52000,
      cols: ["heritage-silk-edit", "mehendi-sangeet-hues"],
      hook: "Auspicious turmeric body contrasted with a jewel rani pallu speckled with handwoven peacock motifs.",
    },
    {
      slug: "damayanti-sindoor-zari-banarasi-saree",
      name: "Damayanti Sindoor Zari Organza Saree",
      color: "Deep Maroon",
      altColor: "Wine Gold",
      fabric: "Kora Organza Silk",
      craft: "Cutwork Brocade",
      priceINR: 46500,
      cols: ["banarasi-bridal-trousseau"],
      hook: "Crisp kora silk organza saree featuring gossamer floral zari borders ideal for intimate daytime ceremonies.",
    },
    {
      slug: "bhavani-indigo-silver-banarasi-saree",
      name: "Bhavani Indigo Rupa Zari Saree",
      color: "Midnight Indigo",
      altColor: "Slate Blue",
      fabric: "Katan Silk",
      craft: "Rupa & Sona Zari",
      priceINR: 64000,
      cols: ["heritage-silk-edit", "twilight-reception-edit"],
      hook: "Midnight indigo mulberry silk illuminated with dual silver-gold zari vines for cocktail trousseau wear.",
    },
    {
      slug: "chitralekha-emerald-katan-saree",
      name: "Chitralekha Emerald Katan Bridal Saree",
      color: "Emerald",
      altColor: "Forest Green",
      fabric: "Katan Silk",
      craft: "Meenakari Kadhua",
      priceINR: 79000,
      cols: ["heritage-silk-edit", "banarasi-bridal-trousseau"],
      hook: "Heirloom emerald green Katan weave with ruby meenakari accents and an ornate temple border.",
    },
  ],
  "reception-gowns": [
    {
      slug: "noor-champagne-reception-gown",
      name: "Noor Champagne Sculpted Gown",
      color: "Champagne",
      altColor: "Warm Ivory",
      fabric: "Silk Tulle",
      craft: "Hand Beadwork",
      priceINR: 92000,
      cols: ["royal-zardozi-2026", "twilight-reception-edit"],
      hook: "Corseted silk-satin bodice paired with cascading champagne French tulle, silver-gold beading, and cape sleeves.",
    },
    {
      slug: "sitara-silver-mist-couture-gown",
      name: "Sitara Silver Mist Couture Gown",
      color: "Ice Silver",
      altColor: "Powder Blue",
      fabric: "Silk Net",
      craft: "Pearl & Cutdana",
      priceINR: 108000,
      cols: ["twilight-reception-edit", "nizam-pearl-zari-edit"],
      hook: "Whisper-light ice silver net gown encrusted with frosted glass beads and luminous freshwater pearl tiers.",
    },
    {
      slug: "zoya-midnight-sequin-trail-gown",
      name: "Zoya Midnight Sequin Trail Gown",
      color: "Midnight Black",
      altColor: "Obsidian Gold",
      fabric: "Silk Georgette",
      craft: "Sequins & Kasab",
      priceINR: 88000,
      cols: ["twilight-reception-edit"],
      hook: "Dramatic evening silhouette in midnight georgette washed with micro-matte sequins and structured shoulders.",
    },
    {
      slug: "mahira-mauve-draped-cape-gown",
      name: "Mahira Mauve Draped Cape Gown",
      color: "Dusky Mauve",
      altColor: "Plum Rose",
      fabric: "Silk Organza",
      craft: "Featherlight Zardozi",
      priceINR: 96000,
      cols: ["twilight-reception-edit"],
      hook: "Sculpted dusty mauve column gown topped with an asymmetrical crystal-embroidered cathedral cape.",
    },
    {
      slug: "fiza-ivory-corset-organza-gown",
      name: "Fiza Ivory Corset Organza Gown",
      color: "Ivory",
      altColor: "Pearl White",
      fabric: "Silk Organza",
      craft: "3D Resham Florals",
      priceINR: 118000,
      cols: ["nizam-pearl-zari-edit", "twilight-reception-edit"],
      hook: "Layered ivory silk organza reception gown adorned with tonal 3D floral appliqués and pearl trails.",
    },
    {
      slug: "anisha-ruby-velvet-evening-gown",
      name: "Anisha Ruby Velvet Evening Gown",
      color: "Ruby Crimson",
      altColor: "Wine Velvet",
      fabric: "Silk Velvet",
      craft: "Antiqued Crystal",
      priceINR: 104000,
      cols: ["royal-zardozi-2026", "twilight-reception-edit"],
      hook: "Regal plunge-neck crimson velvet bodice tapering into a sweeping silk-georgette reception skirt.",
    },
    {
      slug: "kiyara-bronze-pleated-gown",
      name: "Kiyara Antique Bronze Pleated Gown",
      color: "Antique Bronze",
      altColor: "Metallic Taupe",
      fabric: "Silk Tissue",
      craft: "Dabka & Beads",
      priceINR: 86000,
      cols: ["twilight-reception-edit"],
      hook: "Sunray-pleated metallic bronze tissue gown cinched with a hand-beaded zardozi waist belt.",
    },
    {
      slug: "alizeh-powder-aqua-ball-gown",
      name: "Alizeh Powder Aqua Layered Gown",
      color: "Sky Aqua",
      altColor: "Mist Blue",
      fabric: "Silk Tulle",
      craft: "Mirror & Resham",
      priceINR: 79500,
      cols: ["mehendi-sangeet-hues", "twilight-reception-edit"],
      hook: "Fluid aqua-blue silk tulle ball gown embroidered with delicate silver mirror vines and botanical resham.",
    },
    {
      slug: "inaya-rosewood-mermaid-gown",
      name: "Inaya Rosewood Beaded Gown",
      color: "Rosewood",
      altColor: "Mauve Bronze",
      fabric: "Raw Silk",
      craft: "Cutdana Trellis",
      priceINR: 94000,
      cols: ["twilight-reception-edit"],
      hook: "Tailored rosewood silk gown wrapped in geometric cutdana latticework and detachable watteau train.",
    },
    {
      slug: "nishaat-emerald-tulle-reception-gown",
      name: "Nishaat Emerald Tulle Couture Gown",
      color: "Emerald",
      altColor: "Bottle Green",
      fabric: "Silk Tulle",
      craft: "Zardozi & Crystal",
      priceINR: 115000,
      cols: ["royal-zardozi-2026", "twilight-reception-edit"],
      hook: "Jewel emerald tulle reception silhouette featuring antique gold trellis embroidery across the yoke and train.",
    },
  ],
  "trousseau-anarkalis": [
    {
      slug: "aanya-ivory-chikankari-anarkali",
      name: "Aanya Ivory Chikankari Anarkali",
      color: "Ivory",
      altColor: "Pearl Cream",
      fabric: "Pure Georgette",
      craft: "Chikankari & Mukaish",
      priceINR: 46500,
      cols: ["mehendi-sangeet-hues", "nizam-pearl-zari-edit"],
      hook: "32-kali ivory georgette kalidar enriched with Lucknowi bakhiya shadow work and hand-pressed mukaish.",
    },
    {
      slug: "roshni-champagne-kalidar-anarkali",
      name: "Roshni Champagne Kalidar Anarkali",
      color: "Champagne",
      altColor: "Almond Gold",
      fabric: "Chanderi Silk",
      craft: "Dori & Marodi",
      priceINR: 54000,
      cols: ["nizam-pearl-zari-edit"],
      hook: "Floor-length champagne Chanderi anarkali featuring antique gold dori motifs and scalloped organza odhni.",
    },
    {
      slug: "kaveri-coral-gota-anarkali",
      name: "Kaveri Coral Gota Patti Anarkali",
      color: "Coral Pink",
      altColor: "Sindoori Coral",
      fabric: "Mulberry Silk",
      craft: "Gota Patti",
      priceINR: 49000,
      cols: ["mehendi-sangeet-hues"],
      hook: "Festive coral-pink pure silk kalidar embellished with Jaipur hand-knotted gota patti rosettes.",
    },
    {
      slug: "zohra-emerald-velvet-anarkali",
      name: "Zohra Emerald Velvet Winter Anarkali",
      color: "Emerald",
      altColor: "Jade Green",
      fabric: "Silk Velvet",
      craft: "Tilla & Zardozi",
      priceINR: 68000,
      cols: ["nizam-pearl-zari-edit", "royal-zardozi-2026"],
      hook: "Plush emerald silk-velvet yoke paired with gathered crushed tissue kalis and Kashmiri-style tilla cuffs.",
    },
    {
      slug: "leela-kesar-chanderi-anarkali",
      name: "Leela Kesar Chanderi Bridal Anarkali",
      color: "Marigold",
      altColor: "Mustard Gold",
      fabric: "Chanderi Silk",
      craft: "Resham & Gota",
      priceINR: 42500,
      cols: ["mehendi-sangeet-hues"],
      hook: "Breezy sunlit Chanderi silk anarkali tailored for morning pujas and haldi rituals with hand-tasselled doris.",
    },
    {
      slug: "shabnam-lilac-pearl-anarkali",
      name: "Shabnam Lilac Pearl Angrakha Set",
      color: "Lilac Mauve",
      altColor: "Lavender",
      fabric: "Silk Organza",
      craft: "Pearl & Threadwork",
      priceINR: 51500,
      cols: ["nizam-pearl-zari-edit"],
      hook: "Classic angrakha overlap silhouette in silk organza traced with seed pearls and tonal silk embroidery.",
    },
    {
      slug: "nargis-crimson-pishwas-anarkali",
      name: "Nargis Crimson Bridal Pishwas",
      color: "Crimson",
      altColor: "Deep Maroon",
      fabric: "Pure Raw Silk",
      craft: "Zardozi & Dabka",
      priceINR: 74000,
      cols: ["royal-zardozi-2026", "nizam-pearl-zari-edit"],
      hook: "36-panel heritage pishwas ensemble with heavy zardozi daman, fitted churidar, and sheer kiran dupatta.",
    },
    {
      slug: "piya-ivory-mirror-jacket-anarkali",
      name: "Piya Ivory Mirror-Jacket Anarkali",
      color: "Ivory Gold",
      altColor: "Silver Ivory",
      fabric: "Georgette Silk",
      craft: "Mirror & Mukaish",
      priceINR: 56000,
      cols: ["twilight-reception-edit"],
      hook: "Three-piece jacket anarkali pairing a crisp handloom silk inner dress with an abhla-worked open coat.",
    },
    {
      slug: "madhavi-mocha-tissue-anarkali",
      name: "Madhavi Mocha Tissue Trousseau Anarkali",
      color: "Warm Taupe",
      altColor: "Bronze Sand",
      fabric: "Silk Tissue",
      craft: "Antiqued Zari",
      priceINR: 48000,
      cols: ["heritage-silk-edit"],
      hook: "Lustrous muted-taupe tissue ensemble illuminated by delicate antique gold zari bootis throughout.",
    },
    {
      slug: "sana-ice-blue-chikankari-anarkali",
      name: "Sana Ice Blue Chikankari Anarkali",
      color: "Ice Blue",
      altColor: "Powder Mist",
      fabric: "Silk Georgette",
      craft: "Chikankari & Pearl",
      priceINR: 44500,
      cols: ["mehendi-sangeet-hues", "nizam-pearl-zari-edit"],
      hook: "Pastel mist-blue handloom georgette kalidar accented with tonal chikankari stems and delicate pearl edging.",
    },
  ],
  "heritage-dupattas": [
    {
      slug: "zarina-rani-organza-bridal-veil",
      name: "Zarina Rani Organza Bridal Veil",
      color: "Rani Pink",
      altColor: "Crimson",
      fabric: "Silk Organza",
      craft: "Scalloped Zardozi",
      priceINR: 24500,
      cols: ["royal-zardozi-2026"],
      hook: "Sheer silk organza second bridal veil finished with hand-scalloped zardozi borders and traditional gold kiran.",
    },
    {
      slug: "heera-ivory-pearl-scallop-veil",
      name: "Heera Ivory Pearl Scallop Bridal Veil",
      color: "Ivory",
      altColor: "Champagne",
      fabric: "Silk Organza",
      craft: "Pearl & Cutdana",
      priceINR: 26500,
      cols: ["nizam-pearl-zari-edit", "royal-zardozi-2026"],
      hook: "Gossamer ivory bridal veil scattered with floral pearl bootis and deeply scalloped hand-worked margins.",
    },
    {
      slug: "radhika-sindoor-bandhani-odhni",
      name: "Radhika Sindoor Bandhani Bridal Odhni",
      color: "Crimson",
      altColor: "Maroon Gold",
      fabric: "Gajji Silk",
      craft: "Bandhani & Gota",
      priceINR: 28000,
      cols: ["heritage-silk-edit", "royal-zardozi-2026"],
      hook: "Auspicious vermilion Gajji silk odhni hand-knotted with fine shikari bandhej dots and antique gold zardozi.",
    },
    {
      slug: "meera-slate-gota-leheriya-dupatta",
      name: "Meera Ice Mist Gota Bridal Dupatta",
      color: "Ice Blue",
      altColor: "Silver Grey",
      fabric: "Silk Organza",
      craft: "Gota & Sequins",
      priceINR: 18500,
      cols: ["mehendi-sangeet-hues"],
      hook: "Translucent powder-blue organza veil traversed with diagonal gota lines and dainty mirror accents.",
    },
    {
      slug: "kavya-banarasi-katan-zari-dupatta",
      name: "Kavya Banarasi Katan Bridal Dupatta",
      color: "Crimson Gold",
      altColor: "Rose Gold",
      fabric: "Katan Silk",
      craft: "Kadhua Zari",
      priceINR: 34000,
      cols: ["banarasi-bridal-trousseau", "heritage-silk-edit"],
      hook: "Pure Varanasi mulberry silk dupatta featuring dense kadhua meenakari corners and heirloom gold pallu.",
    },
    {
      slug: "tarana-mauve-petal-bridal-veil",
      name: "Tarana Mauve Petal Scallop Veil",
      color: "Dusky Mauve",
      altColor: "Lavender",
      fabric: "French Tulle",
      craft: "Beads & Resham",
      priceINR: 21500,
      cols: ["twilight-reception-edit"],
      hook: "Lightweight reception and phera veil in smoky mauve tulle edged with delicate pearl-and-crystal vine trim.",
    },
    {
      slug: "anandi-saffron-silk-phera-odhni",
      name: "Anandi Saffron Heritage Phera Odhni",
      color: "Saffron Gold",
      altColor: "Marigold",
      fabric: "Chanderi Silk",
      craft: "Badla & Gota",
      priceINR: 19500,
      cols: ["mehendi-sangeet-hues", "heritage-silk-edit"],
      hook: "Sunlit saffron Chanderi dupatta accented with pure silver-gilt badla stars and traditional kiran fringe.",
    },
    {
      slug: "rukmani-terracotta-patola-dupatta",
      name: "Rukmani Terracotta Patola Dupatta",
      color: "Rust Terracotta",
      altColor: "Brick Red",
      fabric: "Tussar Silk",
      craft: "Ikat & Zari",
      priceINR: 25000,
      cols: ["heritage-silk-edit"],
      hook: "Earthy Tussar silk drape inspired by geometric Patan ikat borders finished in heavy antique gold zari.",
    },
    {
      slug: "noorani-rose-tissue-organza-dupatta",
      name: "Noorani Rose Tissue Organza Dupatta",
      color: "Rose Gold",
      altColor: "Blush Pink",
      fabric: "Tissue Organza",
      craft: "Resham & Pearl",
      priceINR: 22500,
      cols: ["banarasi-bridal-trousseau", "nizam-pearl-zari-edit"],
      hook: "Shimmering rose-gold tissue veil illuminated with delicate resham blossoms and hand-knotted tassels.",
    },
    {
      slug: "shreya-emerald-velvet-shawl-dupatta",
      name: "Shreya Emerald Velvet Bridal Shawl",
      color: "Emerald",
      altColor: "Deep Green",
      fabric: "Silk Velvet",
      craft: "Dabka Zardozi",
      priceINR: 42000,
      cols: ["royal-zardozi-2026", "nizam-pearl-zari-edit"],
      hook: "Winter bridal doshala crafted in plush emerald silk-velvet framed with regal royal-court zardozi borders.",
    },
  ],
  "silk-sharara-sets": [
    {
      slug: "farah-crimson-peplum-sharara-set",
      name: "Farah Crimson Peplum Sharara Set",
      color: "Crimson",
      altColor: "Ruby Red",
      fabric: "Pure Raw Silk",
      craft: "Cutdana & Tassels",
      priceINR: 64000,
      cols: ["royal-zardozi-2026", "nizam-pearl-zari-edit"],
      hook: "Sculpted peplum kurti finished with swaying bead-fringe hem and wide-flared pure silk sharara trousers.",
    },
    {
      slug: "henna-emerald-tilla-gharara-set",
      name: "Henna Emerald Tilla Gharara Set",
      color: "Emerald",
      altColor: "Sage Green",
      fabric: "Silk Velvet",
      craft: "Dabka & Gota",
      priceINR: 72000,
      cols: ["mehendi-sangeet-hues", "nizam-pearl-zari-edit"],
      hook: "Traditional Lucknowi ruching above the knee in bottle-emerald silk paired with embroidered short kurta.",
    },
    {
      slug: "gulnar-coral-bandhani-sharara-set",
      name: "Gulnar Coral Patola Sharara Set",
      color: "Coral",
      altColor: "Vermilion Coral",
      fabric: "Gajji Silk",
      craft: "Bandhani & Mirror",
      priceINR: 54000,
      cols: ["mehendi-sangeet-hues"],
      hook: "Playful coral Gajji silk kurti enriched with traditional bandhej patterns and voluminous mirror-worked sharara.",
    },
    {
      slug: "humaira-ivory-nizam-gharara-set",
      name: "Humaira Ivory Nizam Pearl Gharara",
      color: "Ivory",
      altColor: "Champagne",
      fabric: "Tissue Raw Silk",
      craft: "Pearl & Marodi",
      priceINR: 78500,
      cols: ["nizam-pearl-zari-edit"],
      hook: "Heirloom nikah gharara tailored in ivory silk tissue decorated with Deccani pearl jaal and silver marodi.",
    },
    {
      slug: "sahar-bronze-zardozi-sharara-set",
      name: "Sahar Antique Bronze Sharara Set",
      color: "Antique Bronze",
      altColor: "Coffee Gold",
      fabric: "Silk Velvet",
      craft: "Zardozi",
      priceINR: 69000,
      cols: ["royal-zardozi-2026", "twilight-reception-edit"],
      hook: "Lustrous antique bronze velvet kurti with jewel-toned dabka medallions over flowing silk sharara pleats.",
    },
    {
      slug: "naaz-ice-pearl-chikankari-sharara",
      name: "Naaz Ice Pearl Chikankari Sharara",
      color: "Ice Silver",
      altColor: "Mint Mist",
      fabric: "Pure Georgette",
      craft: "Chikankari & Sequins",
      priceINR: 48000,
      cols: ["nizam-pearl-zari-edit", "mehendi-sangeet-hues"],
      hook: "Weightless frosted-silver chikankari short kurti and tiered sharara with airy embroidered tulle dupatta.",
    },
    {
      slug: "mehak-marigold-mirror-sharara-set",
      name: "Mehak Marigold Mirror Sharara Set",
      color: "Marigold",
      altColor: "Turmeric Yellow",
      fabric: "Chanderi Silk",
      craft: "Mirror & Gota",
      priceINR: 39500,
      cols: ["mehendi-sangeet-hues"],
      hook: "Radiant haldi-ready Chanderi sharara suit detailed with real-glass shisha work and scalloped gota borders.",
    },
    {
      slug: "dilruba-rani-brocade-sharara-set",
      name: "Dilruba Rani Brocade Gharara Set",
      color: "Rani Pink",
      altColor: "Rose Magenta",
      fabric: "Banarasi Brocade",
      craft: "Kadhua Zari",
      priceINR: 61000,
      cols: ["banarasi-bridal-trousseau", "heritage-silk-edit"],
      hook: "Varanasi zari brocade short kurti worn over rich magenta Katan silk gharara with scalloped gota patti.",
    },
    {
      slug: "tamanna-champagne-gotapatti-sharara",
      name: "Tamanna Champagne Gota Sharara Set",
      color: "Champagne Gold",
      altColor: "Ivory Gold",
      fabric: "Silk Organza",
      craft: "Gota & Mukaish",
      priceINR: 58500,
      cols: ["nizam-pearl-zari-edit"],
      hook: "Luminous champagne tissue silk sharara ensemble twinkling with hand-pressed badla mukaish and gota.",
    },
    {
      slug: "ruksar-deep-plum-velvet-sharara",
      name: "Ruksar Deep Plum Velvet Sharara Set",
      color: "Deep Maroon",
      altColor: "Wine Plum",
      fabric: "Silk Velvet",
      craft: "Nakshi & Pearl",
      priceINR: 76000,
      cols: ["royal-zardozi-2026", "nizam-pearl-zari-edit"],
      hook: "Velvet winter wedding sharara crafted with ornate antique nakshi borders around the kurti hem and neckline.",
    },
  ],
  "indo-western-drapes": [
    {
      slug: "ishita-mauve-pre-draped-saree",
      name: "Ishita Mauve Pre-Draped Couture Saree",
      color: "Dusky Mauve",
      altColor: "Lilac Rose",
      fabric: "Silk Georgette",
      craft: "Pearl & Crystal",
      priceINR: 59000,
      cols: ["twilight-reception-edit"],
      hook: "Pre-pleated ready-to-wear mauve georgette saree anchored by a hand-beaded corset blouse and cape sleeves.",
    },
    {
      slug: "riya-midnight-metallic-cocktail-drape",
      name: "Riya Midnight Metallic Cocktail Drape",
      color: "Midnight Black",
      altColor: "Charcoal Silver",
      fabric: "Silk Lycra Blend",
      craft: "Sequins & Cutdana",
      priceINR: 66000,
      cols: ["twilight-reception-edit"],
      hook: "Architectural obsidian reception drape finished with crystal-tasseled pallu and structured bustier.",
    },
    {
      slug: "kiara-firozi-mirror-belted-drape",
      name: "Kiara Firozi Mirror Belted Drape",
      color: "Sky Aqua",
      altColor: "Turquoise Blue",
      fabric: "Pure Organza",
      craft: "Mirror & Resham",
      priceINR: 48500,
      cols: ["mehendi-sangeet-hues", "twilight-reception-edit"],
      hook: "Poolside mehendi draped saree cinched at the waist with a floral mirrorwork kamarbandh belt.",
    },
    {
      slug: "saanvi-taupe-organza-jacket-drape",
      name: "Saanvi Taupe Organza Cape Drape",
      color: "Warm Taupe",
      altColor: "Bronze",
      fabric: "Silk Organza",
      craft: "Thread & Zari",
      priceINR: 62000,
      cols: ["twilight-reception-edit", "nizam-pearl-zari-edit"],
      hook: "Pre-stitched bronze organza dhoti-saree layered with a sheer floor-sweeping embroidered summer cape.",
    },
    {
      slug: "esha-champagne-corset-saree-drape",
      name: "Esha Champagne Corset Saree Drape",
      color: "Champagne Gold",
      altColor: "Sand Gold",
      fabric: "Silk Tissue",
      craft: "Beads & Dabka",
      priceINR: 72000,
      cols: ["twilight-reception-edit", "royal-zardozi-2026"],
      hook: "Metallic champagne tissue drape fused with a boned crystal corset and sculpted shoulder pallu.",
    },
    {
      slug: "tanya-crimson-ruffle-drape-saree",
      name: "Tanya Crimson Fringe Cocktail Drape",
      color: "Crimson",
      altColor: "Scarlet",
      fabric: "Silk Crepe",
      craft: "Cutdana Fringe",
      priceINR: 56000,
      cols: ["twilight-reception-edit"],
      hook: "Sleek scarlet silk-crepe cocktail drape featuring a dramatic hand-beaded fringe blouse for effortless style.",
    },
    {
      slug: "diya-ice-silver-cape-pant-drape",
      name: "Diya Ice Silver Jacket Drape Set",
      color: "Ice Silver",
      altColor: "Pearl Grey",
      fabric: "Silk Net",
      craft: "Pearl & Sequins",
      priceINR: 64500,
      cols: ["twilight-reception-edit", "nizam-pearl-zari-edit"],
      hook: "Wide-leg tailored silk trousers paired with an embroidered bustier and dramatic pearl-trimmed organza drape.",
    },
    {
      slug: "megha-lavender-kadhua-cape-saree",
      name: "Megha Lavender Woven Cape Drape",
      color: "Lavender",
      altColor: "Dusky Violet",
      fabric: "Khaddi Georgette",
      craft: "Handloom & Beading",
      priceINR: 61500,
      cols: ["banarasi-bridal-trousseau", "twilight-reception-edit"],
      hook: "Fusion Banarasi Khaddi saree pre-stitched with pleated waist symmetry and beaded high-neck cape.",
    },
    {
      slug: "shriya-ivory-pearl-dhoti-drape",
      name: "Shriya Ivory Pearl Dhoti Drape",
      color: "Ivory",
      altColor: "Off White",
      fabric: "Raw Silk",
      craft: "Pearl & Resham",
      priceINR: 54000,
      cols: ["nizam-pearl-zari-edit"],
      hook: "Modern dhoti-pleated bridal reception drape trimmed in scalloped pearl lace and an asymmetric capelet.",
    },
    {
      slug: "kavita-emerald-zari-draped-skirt-set",
      name: "Kavita Emerald Draped Skirt Set",
      color: "Emerald",
      altColor: "Forest Green",
      fabric: "Silk Crepe",
      craft: "Zardozi",
      priceINR: 68500,
      cols: ["mehendi-sangeet-hues", "twilight-reception-edit"],
      hook: "Emerald draped wrap skirt with slit detail paired with an off-shoulder zardozi bustier and sheer stole.",
    },
  ],
  "sangeet-lehengas": [
    {
      slug: "naina-emerald-sangeet-lehenga",
      name: "Naina Emerald Mirror Sangeet Lehenga",
      color: "Emerald",
      altColor: "Jade Green",
      fabric: "Raw Silk",
      craft: "Zardozi & Mirror",
      priceINR: 88000,
      cols: ["mehendi-sangeet-hues"],
      hook: "Lightweight raw-silk emerald flare crafted for sangeet dance floors with shimmering antique mirrorwork.",
    },
    {
      slug: "kavisha-coral-bandhej-lehenga",
      name: "Kavisha Coral Bandhej Sangeet Lehenga",
      color: "Coral Pink",
      altColor: "Tangerine",
      fabric: "Gajji Silk",
      craft: "Patola & Mirror",
      priceINR: 76000,
      cols: ["mehendi-sangeet-hues"],
      hook: "Vibrant coral-tangerine Patola print and bandhej inspired bridal lehenga trimmed in crisp gota borders.",
    },
    {
      slug: "mira-firozi-abhla-mehendi-lehenga",
      name: "Mira Firozi Abhla Mehendi Lehenga",
      color: "Sky Aqua",
      altColor: "Peacock Turquoise",
      fabric: "Silk Organza",
      craft: "Abhla Mirrorwork",
      priceINR: 68000,
      cols: ["mehendi-sangeet-hues"],
      hook: "Breezy sky-aqua mehendi silhouette studded with geometric abhla mirrors and colourful resham daisies.",
    },
    {
      slug: "sunaina-haldi-kesar-gota-lehenga",
      name: "Sunaina Haldi Kesar Gota Lehenga",
      color: "Marigold",
      altColor: "Mustard Rani",
      fabric: "Chanderi Silk",
      craft: "Gota Patti",
      priceINR: 62000,
      cols: ["mehendi-sangeet-hues"],
      hook: "Sun-kissed saffron and rani-pink contrast lehenga in airy Chanderi woven for sunlit morning festivities.",
    },
    {
      slug: "aditi-ochre-rajwadi-mehendi-lehenga",
      name: "Aditi Ochre Rajwadi Bandhej Lehenga",
      color: "Antique Ochre",
      altColor: "Mustard Gold",
      fabric: "Tissue Silk",
      craft: "Marodi & Gota",
      priceINR: 82000,
      cols: ["mehendi-sangeet-hues", "royal-zardozi-2026"],
      hook: "Heritage Rajasthani ochre tissue panels elevated with peacock marodi borders and contrast rani odhni.",
    },
    {
      slug: "pihu-champagne-resham-sangeet-lehenga",
      name: "Pihu Champagne Resham Sangeet Lehenga",
      color: "Champagne",
      altColor: "Soft Gold",
      fabric: "Silk Georgette",
      craft: "Resham & Mukaish",
      priceINR: 74000,
      cols: ["mehendi-sangeet-hues", "twilight-reception-edit"],
      hook: "Fluid georgette skirt scattered with twinkling gold mukaish constellations paired with mirror-cut blouse.",
    },
    {
      slug: "vedika-rani-phulkari-fusion-lehenga",
      name: "Vedika Rani Zari Dance Lehenga",
      color: "Rani Pink",
      altColor: "Hot Pink",
      fabric: "Raw Silk",
      craft: "Resham & Gota",
      priceINR: 79000,
      cols: ["mehendi-sangeet-hues"],
      hook: "Lively rani pink 20-panel flare celebrating festive Indian floral motifs stitched with silk resham threads.",
    },
    {
      slug: "ananya-midnight-glitz-sangeet-lehenga",
      name: "Ananya Midnight Sequin Sangeet Lehenga",
      color: "Midnight Black",
      altColor: "Gunmetal Gold",
      fabric: "Silk Georgette",
      craft: "Micro Sequins",
      priceINR: 94000,
      cols: ["twilight-reception-edit", "mehendi-sangeet-hues"],
      hook: "Starry midnight sangeet lehenga featuring chevron micro-sequin cascades and structured halter choli.",
    },
    {
      slug: "kriti-pastel-lilac-floral-lehenga",
      name: "Kriti Pastel Lilac Floral Lehenga",
      color: "Lavender Mauve",
      altColor: "Blush Lilac",
      fabric: "Silk Organza",
      craft: "French Knot & Pearl",
      priceINR: 71500,
      cols: ["nizam-pearl-zari-edit", "mehendi-sangeet-hues"],
      hook: "Dreamy pastel lilac silk organza panels embroidered with hand-painted floral sprays and pearl highlights.",
    },
    {
      slug: "mahika-crimson-teal-patola-lehenga",
      name: "Mahika Crimson-Teal Patola Lehenga",
      color: "Crimson",
      altColor: "Teal Green",
      fabric: "Katan Silk",
      craft: "Patola Embroidery",
      priceINR: 98000,
      cols: ["heritage-silk-edit", "mehendi-sangeet-hues"],
      hook: "Richly saturated crimson and peacock teal silk lehenga honoring heirloom Gujarati patola geometry.",
    },
  ],
  "kanjivaram-sarees": [
    {
      slug: "kalyani-temple-border-kanjivaram-saree",
      name: "Kalyani Temple Korvai Kanjivaram Saree",
      color: "Crimson Gold",
      altColor: "Peacock Red",
      fabric: "Kanjivaram Silk",
      craft: "Korvai Temple Weave",
      priceINR: 84000,
      cols: ["heritage-silk-edit"],
      hook: "Three-shuttle korvai Kanjivaram silk boasting sacred rudraksha and annapakshi motifs with pure zari.",
    },
    {
      slug: "revathi-indigo-patola-heirloom-saree",
      name: "Revathi Indigo Navratna Patola Saree",
      color: "Midnight Indigo",
      altColor: "Slate Blue",
      fabric: "Patola Silk",
      craft: "Double Ikat Inspired",
      priceINR: 92000,
      cols: ["heritage-silk-edit"],
      hook: "Deep indigo silk body framed with geometric navratna florals and a rich heirloom zari pallu.",
    },
    {
      slug: "sridevi-rust-marigold-bandhej-kanjivaram",
      name: "Sridevi Rust Marigold Tissue Kanjivaram",
      color: "Rust Terracotta",
      altColor: "Burnt Orange",
      fabric: "Tissue Kanjivaram",
      craft: "Zari Tissue & Bandhej",
      priceINR: 76000,
      cols: ["heritage-silk-edit", "banarasi-bridal-trousseau"],
      hook: "Burnished terracotta tissue weave dotted with saffron marigold motifs for traditional muhurtham rituals.",
    },
    {
      slug: "janaki-mustard-rani-korvai-kanjivaram",
      name: "Janaki Turmeric & Rani Korvai Kanjivaram",
      color: "Mustard Rani",
      altColor: "Haldi Pink",
      fabric: "Mulberry Silk",
      craft: "Traditional Korvai",
      priceINR: 69000,
      cols: ["heritage-silk-edit", "mehendi-sangeet-hues"],
      hook: "Iconic turmeric-gold body interlocked cleanly via korvai pit-loom joinery to a vibrant rani contrast border.",
    },
    {
      slug: "lakshmi-maroon-yali-kanjivaram-saree",
      name: "Lakshmi Maroon Yali Kanjivaram Saree",
      color: "Deep Maroon",
      altColor: "Wine Gold",
      fabric: "Pure Kanjivaram Silk",
      craft: "Yali & Chakra Brocade",
      priceINR: 112000,
      cols: ["heritage-silk-edit", "royal-zardozi-2026"],
      hook: "Ceremonial maroon Kanjivaram silk richly woven with auspicious yali and lotus-pond zari medallions.",
    },
    {
      slug: "vasanti-saffron-peacock-kanjivaram",
      name: "Vasanti Saffron Peacock Kanjivaram",
      color: "Saffron Gold",
      altColor: "Mango Yellow",
      fabric: "Kanjivaram Silk",
      craft: "Mayil Chakram Zari",
      priceINR: 74500,
      cols: ["heritage-silk-edit"],
      hook: "Radiant saffron silk woven with mayil chakram peacock medallions and a grand zari-rich bridal pallu.",
    },
    {
      slug: "subhadra-lavender-silver-kanjivaram",
      name: "Subhadra Lavender Pastel Kanjivaram",
      color: "Lavender Mauve",
      altColor: "Silver Lilac",
      fabric: "Mulberry Silk",
      craft: "Pastel Korvai Zari",
      priceINR: 78000,
      cols: ["heritage-silk-edit", "twilight-reception-edit"],
      hook: "Modern heirloom lavender Kanjivaram finished in delicate silver-gold zari vines for contemporary brides.",
    },
    {
      slug: "parvati-rani-kattam-kanjivaram-saree",
      name: "Parvati Rani Checks Kanjivaram Saree",
      color: "Rani Pink",
      altColor: "Magenta",
      fabric: "Kanjivaram Silk",
      craft: "Kattam & Vairaoosi",
      priceINR: 81000,
      cols: ["heritage-silk-edit", "banarasi-bridal-trousseau"],
      hook: "Fine needle-line vairaoosi stripes intersecting classic kattam silk checks in radiant bridal rani.",
    },
    {
      slug: "kaveri-lotus-meenakari-patola-saree",
      name: "Kaveri Lotus Meenakari Patola Saree",
      color: "Rose Gold",
      altColor: "Coral Salmon",
      fabric: "Mulberry Silk",
      craft: "Meenakari Patola",
      priceINR: 96000,
      cols: ["heritage-silk-edit"],
      hook: "Soft rose-coral silk body woven with auspicious blooming lotuses and antique temple border trim.",
    },
    {
      slug: "devi-sindoor-bandhani-kanjivaram-saree",
      name: "Devi Sindoor Bandhani Kanjivaram",
      color: "Sindoori Crimson",
      altColor: "Red Gold",
      fabric: "Pure Silk",
      craft: "Bandhani & Korvai",
      priceINR: 118000,
      cols: ["royal-zardozi-2026", "heritage-silk-edit"],
      hook: "Collector's marriage silk uniting Gujarati hand-tied bandhani circles with South Indian korvai gold zari.",
    },
  ],
  "bridal-blouses-capes": [
    {
      slug: "malvika-crystal-tissue-bridal-blouse",
      name: "Malvika Crystal Tissue Bridal Choli",
      color: "Champagne",
      altColor: "Antique Gold",
      fabric: "Silk Tissue",
      craft: "Crystal & Zardozi",
      priceINR: 28500,
      cols: ["royal-zardozi-2026", "twilight-reception-edit"],
      hook: "Bespoke sweetheart-neck bridal blouse handcrafted with miniature crystal jaal, dabka, and tasseled sleeves.",
    },
    {
      slug: "tara-ivory-pearl-scalloped-blouse",
      name: "Tara Ivory Pearl Scalloped Blouse",
      color: "Ivory",
      altColor: "Pearl Cream",
      fabric: "Raw Silk",
      craft: "Pearl & Resham",
      priceINR: 24500,
      cols: ["nizam-pearl-zari-edit"],
      hook: "Delicately tailored ivory raw-silk choli adorned with freshwater pearl fringes and scalloped lace cuffs.",
    },
    {
      slug: "noorani-champagne-zardozi-choli",
      name: "Noorani Champagne Zardozi Bridal Choli",
      color: "Champagne Gold",
      altColor: "Antique Sand",
      fabric: "Pure Raw Silk",
      craft: "Dabka & Nakshi",
      priceINR: 34000,
      cols: ["royal-zardozi-2026"],
      hook: "Heirloom bridal blouse cut for impeccable posture, covered edge-to-edge in floral antique gold nakshi.",
    },
    {
      slug: "ishani-crimson-tassel-peplum-blouse",
      name: "Ishani Crimson Tassel Couture Blouse",
      color: "Crimson",
      altColor: "Ruby Red",
      fabric: "Raw Silk",
      craft: "Cutdana & Beadwork",
      priceINR: 29500,
      cols: ["royal-zardozi-2026", "twilight-reception-edit"],
      hook: "Statement ruby-red bridal blouse featuring glass-bead fringe sleeves and deep sculpted back tie.",
    },
    {
      slug: "aarna-bronze-architectural-choli",
      name: "Aarna Bronze Architectural Bridal Blouse",
      color: "Antique Bronze",
      altColor: "Espresso Gold",
      fabric: "Silk Velvet",
      craft: "Dabka Zardozi",
      priceINR: 31500,
      cols: ["royal-zardozi-2026", "nizam-pearl-zari-edit"],
      hook: "Warm espresso-bronze velvet blouse tailored to elevate Banarasi and Kanjivaram wedding sarees.",
    },
    {
      slug: "vaishali-ice-pearl-sheer-cape",
      name: "Vaishali Ice Pearl Sheer Bridal Cape",
      color: "Ice Silver",
      altColor: "Powder White",
      fabric: "Silk Net",
      craft: "Pearl & Cutdana",
      priceINR: 26000,
      cols: ["twilight-reception-edit", "nizam-pearl-zari-edit"],
      hook: "Translucent embroidered shrug-cape in frosted silver tulle ideal for layering over cocktail lehengas and gowns.",
    },
    {
      slug: "amrita-emerald-velvet-shahi-choli",
      name: "Amrita Emerald Velvet Shahi Blouse",
      color: "Emerald",
      altColor: "Forest Green",
      fabric: "Silk Velvet",
      craft: "Marodi & Pearl",
      priceINR: 32500,
      cols: ["mehendi-sangeet-hues", "royal-zardozi-2026"],
      hook: "Deep emerald silk-velvet elbow-sleeve blouse inlaid with delicate pearl flowers and gold kiran borders.",
    },
    {
      slug: "chahat-gold-resham-jacket-overlay",
      name: "Chahat Gold Resham Couture Jacket",
      color: "Antique Gold",
      altColor: "Champagne",
      fabric: "Silk Organza",
      craft: "Resham & Mukaish",
      priceINR: 38000,
      cols: ["nizam-pearl-zari-edit", "twilight-reception-edit"],
      hook: "Floor-grazing open jacket cape in sheer antique gold organza embellished with floral vine embroidery.",
    },
    {
      slug: "kanak-ochre-gota-mirror-choli",
      name: "Kanak Ochre Gota Mirror Choli",
      color: "Antique Ochre",
      altColor: "Marigold",
      fabric: "Chanderi Silk",
      craft: "Gota & Mirror",
      priceINR: 18500,
      cols: ["mehendi-sangeet-hues"],
      hook: "Light yet ornate sangeet choli adorned with hand-stitched gota ribbons and sparkling geometric mirrors.",
    },
    {
      slug: "bhairavi-crimson-teal-patola-blouse",
      name: "Bhairavi Crimson Patola Jewel Blouse",
      color: "Crimson",
      altColor: "Peacock Teal",
      fabric: "Katan Silk",
      craft: "Patola Zari",
      priceINR: 22500,
      cols: ["heritage-silk-edit", "banarasi-bridal-trousseau"],
      hook: "Multi-hued hand-embroidered blouse designed to pair harmoniously across crimson, rani, and emerald weaves.",
    },
  ],
};

import { resolveColorDefinition } from "@repo/utils";

function deriveFactualDiscoveryFields(params: {
  item: {
    name: string;
    hook: string;
    color: string;
    altColor: string;
    fabric: string;
    craft: string;
    cols: string[];
  };
  catSlug: string;
  catName: string;
  priceINR: number;
  isFeatured: boolean;
  idx: number;
}) {
  const { item, catSlug, priceINR, isFeatured, idx } = params;
  const textBlob = `${item.name} ${item.hook} ${item.fabric} ${item.craft} ${item.color} ${item.cols.join(" ")}`.toLowerCase();

  const colorDef = resolveColorDefinition(item.color);
  const altColorDef = resolveColorDefinition(item.altColor);
  const isDualTone =
    colorDef.isDualTone ||
    textBlob.includes("dual-tone") ||
    textBlob.includes("dual tone") ||
    textBlob.includes(" and gold") ||
    textBlob.includes("&");
  const isMulticolour =
    colorDef.isMulticolour ||
    textBlob.includes("multicolour") ||
    textBlob.includes("navratna") ||
    textBlob.includes("ombre") ||
    textBlob.includes("ombré");

  const metallicAccent =
    textBlob.includes("rose gold")
      ? "Rose Gold"
      : textBlob.includes("antique gold") || textBlob.includes("zari") || textBlob.includes("zardozi") || textBlob.includes("gold")
        ? "Antique Gold"
        : textBlob.includes("silver") || textBlob.includes("mirror") || textBlob.includes("crystal")
          ? "Silver"
          : textBlob.includes("copper")
            ? "Copper"
            : textBlob.includes("bronze")
              ? "Bronze"
              : null;

  // Factual fabrics extracted only from the item's actual fabric & description
  const fabrics = new Set<string>();
  const FABRIC_MAP: Array<[RegExp, string]> = [
    [/raw silk/i, "Raw Silk"],
    [/banarasi/i, "Banarasi Silk"],
    [/katan silk|katan/i, "Katan Silk"],
    [/velvet/i, "Velvet"],
    [/organza/i, "Organza"],
    [/georgette/i, "Georgette"],
    [/chiffon/i, "Chiffon"],
    [/net|tulle/i, "Net"],
    [/satin/i, "Satin"],
    [/brocade/i, "Brocade"],
    [/tissue/i, "Tissue Silk"],
    [/cotton silk/i, "Cotton Silk"],
    [/chanderi/i, "Chanderi Silk"],
    [/kanjivaram|kanjeevaram/i, "Kanjivaram Silk"],
    [/mulberry/i, "Mulberry Silk"],
    [/crepe/i, "Crepe Silk"],
    [/silk/i, "Pure Silk"],
  ];
  for (const [re, label] of FABRIC_MAP) {
    if (re.test(`${item.fabric} ${item.hook} ${item.name}`)) fabrics.add(label);
  }
  if (fabrics.size === 0) fabrics.add("Pure Silk");

  // Factual embroidery & craftsmanship techniques from item.craft & description
  const crafts = new Set<string>();
  const CRAFT_MAP: Array<[RegExp, string]> = [
    [/zardozi/i, "Zardozi"],
    [/\bzari\b/i, "Zari"],
    [/gota patti/i, "Gota Patti"],
    [/chikankari/i, "Chikankari"],
    [/\baari\b/i, "Aari"],
    [/dabka/i, "Dabka"],
    [/kundan/i, "Kundan"],
    [/mirror/i, "Mirror Work"],
    [/sequin/i, "Sequins"],
    [/pearl|moti/i, "Pearls"],
    [/resham/i, "Resham"],
    [/cutdana/i, "Cutdana"],
    [/thread/i, "Threadwork"],
    [/stone|crystal/i, "Stonework"],
    [/hand-embroider|handloom|hand/i, "Hand Embroidery"],
    [/kadhua/i, "Kadhua"],
    [/meenakari/i, "Meenakari"],
    [/bandhani/i, "Bandhani"],
    [/nakshi/i, "Nakshi"],
  ];
  for (const [re, label] of CRAFT_MAP) {
    if (re.test(`${item.craft} ${item.hook} ${item.name}`)) crafts.add(label);
  }
  if (crafts.size === 0) crafts.add("Hand Embroidery");

  // Factual occasions matching garment category & motifs
  const occasions = new Set<string>();
  if (catSlug === "bridal-lehengas" || catSlug === "heritage-dupattas") {
    occasions.add("Wedding");
    occasions.add("Trousseau");
  }
  if (catSlug === "banarasi-sarees" || catSlug === "kanjivaram-sarees") {
    occasions.add("Wedding");
    occasions.add("Festive Wear");
    occasions.add("Trousseau");
  }
  if (catSlug === "reception-gowns" || catSlug === "indo-western-drapes") {
    occasions.add("Reception");
    occasions.add("Cocktail");
    occasions.add("Engagement");
  }
  if (catSlug === "trousseau-anarkalis" || catSlug === "silk-sharara-sets") {
    occasions.add("Engagement");
    occasions.add("Sangeet");
    occasions.add("Festive Wear");
  }
  if (catSlug === "bridal-blouses-capes") {
    occasions.add("Wedding");
    occasions.add("Sangeet");
    occasions.add("Cocktail");
  }
  if (item.cols.includes("mehendi-sangeet-hues")) {
    occasions.add("Mehendi");
    occasions.add("Sangeet");
  }
  if (
    colorDef.slug === "haldi-ochre" ||
    textBlob.includes("haldi") ||
    textBlob.includes("mustard") ||
    textBlob.includes("marigold")
  ) {
    occasions.add("Haldi");
  }
  if (textBlob.includes("destination") || fabrics.has("Organza") || fabrics.has("Chiffon")) {
    occasions.add("Destination Wedding");
  }

  // Factual styles & motifs
  const styles = new Set<string>();
  if (textBlob.includes("royal") || textBlob.includes("maharani") || textBlob.includes("rajwada") || priceINR >= 95000) {
    styles.add("Royal");
  }
  if (textBlob.includes("regal") || textBlob.includes("nizam") || priceINR >= 110000) {
    styles.add("Regal");
  }
  if (textBlob.includes("heritage") || textBlob.includes("kadhua") || textBlob.includes("temple") || catSlug === "banarasi-sarees" || catSlug === "kanjivaram-sarees") {
    styles.add("Heritage");
    styles.add("Traditional");
  }
  if (textBlob.includes("mughal") || textBlob.includes("jharokha") || textBlob.includes("architectural")) {
    styles.add("Mughal-Inspired");
  }
  if (catSlug === "reception-gowns" || catSlug === "indo-western-drapes") {
    styles.add("Contemporary");
  }
  if (textBlob.includes("minimal") || textBlob.includes("sheer") || priceINR <= 35000) {
    styles.add("Minimalist");
  }
  if (styles.size === 0) styles.add("Traditional");

  const motifs = new Set<string>();
  if (textBlob.includes("floral") || textBlob.includes("gulab") || textBlob.includes("lotus") || textBlob.includes("botanical")) motifs.add("Floral");
  if (textBlob.includes("paisley") || textBlob.includes("ambi")) motifs.add("Paisley");
  if (textBlob.includes("geometric") || textBlob.includes("chevron") || textBlob.includes("jaali")) motifs.add("Geometric");
  if (textBlob.includes("architectural") || textBlob.includes("jharokha")) motifs.add("Architectural");
  if (textBlob.includes("scallop")) motifs.add("Scalloped");
  if (textBlob.includes("booti") || textBlob.includes("buti")) motifs.add("Booti");
  if (motifs.size === 0) motifs.add("Traditional");

  const embellishmentLevel: "Heavy" | "Medium" | "Lightweight" =
    priceINR >= 85000 || crafts.has("Zardozi") || crafts.has("Dabka")
      ? "Heavy"
      : priceINR <= 38000 || fabrics.has("Organza") || fabrics.has("Chiffon")
        ? "Lightweight"
        : "Medium";

  const silhouetteMap: Record<string, string> = {
    "bridal-lehengas": "24-Kali Bridal Lehenga",
    "banarasi-sarees": "6.4m Handloom Drape",
    "reception-gowns": "Floor-Length Couture Gown",
    "trousseau-anarkalis": "Flared Floor Anarkali",
    "heritage-dupattas": "Bridal Veil & Odhni",
    "silk-sharara-sets": "Wide-Leg Sharara Ensemble",
    "indo-western-drapes": "Pre-Draped Couture Silhouette",
    "sangeet-mehendi-edits": "Pre-Stitched Movement Lehenga",
    "kanjivaram-sarees": "Classic Zari Border Saree",
    "bridal-blouses-capes": "Tailored Couture Choli & Cape",
  };

  return {
    primaryColorFamily: colorDef.colorFamily,
    primaryShade: colorDef.shadeName,
    primaryColorHex: colorDef.hexPrimary,
    secondaryShade: isDualTone ? item.altColor || altColorDef.shadeName : null,
    secondaryColorHex: colorDef.hexSecondary ?? (isDualTone ? altColorDef.hexPrimary : null),
    metallicAccent,
    isDualTone,
    isMulticolour,
    paletteTone: colorDef.paletteTone,
    fabrics: Array.from(fabrics),
    embroideryTechniques: Array.from(crafts),
    occasions: Array.from(occasions),
    styles: Array.from(styles),
    motifs: Array.from(motifs),
    embellishmentLevel,
    silhouette: silhouetteMap[catSlug] ?? "Bespoke Couture Silhouette",
    neckline: catSlug.includes("saree") || catSlug.includes("dupatta") ? null : idx % 2 === 0 ? "Sweetheart" : "Jewel Boat Neck",
    sleeveStyle: catSlug.includes("saree") || catSlug.includes("dupatta") ? null : idx % 3 === 0 ? "Full Embellished" : "Elbow Heritage Sleeve",
    borderStyle: textBlob.includes("scallop") ? "Scalloped Zari Border" : "Hand-Finished Zari Border",
    customizationAvailable: true,
    searchPopularityScore: isFeatured ? 35 - idx * 3 : Math.max(4, 18 - idx),
  };
}

function buildRoundedOriginalPrice(basePricePaise: number, factorNumerator: number): number {
  const raw = Math.round((basePricePaise * factorNumerator) / 100);
  // Round to nearest ₹500 (50,000 paise) for clean retail pricing
  return Math.ceil(raw / 50000) * 50000;
}

/**
 * Generates deterministically staggered products across all 10 categories (10 products per category = 100 total):
 * - Featured: 20 products (idx 0 & 1 of each category)
 * - New Arrivals: 25 products (createdAt 1-12 days ago; categories 0-4 have 3, categories 5-9 have 2)
 * - Discounted: 30 products (idx 0, 4, 8 of each category)
 */
export function buildDemoCatalog100(referenceNow = new Date()): SeedProductSpec[] {
  const result: SeedProductSpec[] = [];
  let videoIndex = 0;

  SEED_CATEGORIES.forEach((cat, cIdx) => {
    const blueprint = CATALOG_BLUEPRINT[cat.slug]!;
    const pool = CATEGORY_POOLS[cat.slug]!;

    blueprint.forEach((item, idx) => {
      const isFeatured = idx === 0 || idx === 1;
      const isNewArrival = cIdx < 5 ? idx === 1 || idx === 7 || idx === 9 : idx === 1 || idx === 9;
      const isDiscounted = idx === 0 || idx === 4 || idx === 8;

      const basePricePaise = item.priceINR * 100;
      const originalPricePaise = isDiscounted
        ? buildRoundedOriginalPrice(basePricePaise, 114 + ((cIdx + idx) % 5))
        : null;

      // Realistic date variation: 25 New Arrivals staggered cleanly over the past 1-12 days;
      // remaining 75 older catalog items staggered over 25-175 days prior.
      const daysAgo = isNewArrival
        ? 1 + ((cIdx * 3 + idx) % 12)
        : 25 + ((cIdx * 13 + idx * 7) % 150);
      const hoursOffset = (cIdx * 5 + idx * 3) % 23;
      const createdAt = new Date(
        referenceNow.getTime() - daysAgo * 24 * 60 * 60 * 1000 - hoursOffset * 60 * 60 * 1000
      );

      // Select 4 distinct gallery images rotated per product so cards in each category look visually varied.
      const galleryPhotos: MediaAsset[] = [];
      for (let g = 0; g < 4; g++) {
        galleryPhotos.push(pool[(idx + g * 2) % pool.length]!);
      }

      const images: SeedProductSpec["images"] = galleryPhotos.map((img, mIdx) => ({
        cloudinaryPublicId: `seed/${item.slug}-img-${mIdx + 1}`,
        secureUrl: img.secureUrl,
        width: img.width,
        height: img.height,
        format: img.format,
        fileSizeBytes: img.fileSizeBytes,
        altText: `${item.name} — View ${mIdx + 1}`,
        displayOrder: mIdx,
        isPrimary: mIdx === 0,
      }));

      // Include a showcase video clip (making 5 media assets total) on 6 signature featured pieces
      if (isFeatured && cIdx < 6 && idx === 0) {
        const videoUrl = CLOUD_MEDIA.videos[videoIndex % CLOUD_MEDIA.videos.length]!;
        videoIndex++;
        images.push({
          cloudinaryPublicId: `seed/${item.slug}-video`,
          secureUrl: videoUrl,
          width: 478,
          height: 850,
          format: "mp4",
          fileSizeBytes: 2450000,
          altText: `${item.name} — Runway Showcase Video`,
          displayOrder: 4,
          isPrimary: false,
        });
      }

      const serialNum = String(cIdx * 10 + idx + 1).padStart(3, "0");
      const isFreeSizeDrapes =
        cat.slug === "banarasi-sarees" ||
        cat.slug === "kanjivaram-sarees" ||
        cat.slug === "heritage-dupattas";

      const variants: SeedProductSpec["variants"] = isFreeSizeDrapes
        ? [
            {
              sku: `YB-${cat.code}-${serialNum}-STD`,
              name: `${item.color} — Standard Heirloom Length`,
              attributes: {
                Color: item.color,
                Size: cat.slug === "heritage-dupattas" ? "2.5m Veil" : "6.4m with Blouse",
                imageUrl: images[0]!.secureUrl,
              },
              priceOverridePaise: null,
              displayOrder: 0,
            },
            {
              sku: `YB-${cat.code}-${serialNum}-ALT`,
              name: `${item.altColor} — Custom Blouse Tailoring`,
              attributes: {
                Color: item.altColor,
                Size: "Custom Stitched Blouse",
                imageUrl: images[1]!.secureUrl,
              },
              priceOverridePaise: basePricePaise + 350000, // +₹3,500 custom tailoring option
              displayOrder: 1,
            },
          ]
        : [
            {
              sku: `YB-${cat.code}-${serialNum}-CUSTOM`,
              name: `${item.color} — Bespoke Sizing`,
              attributes: {
                Color: item.color,
                Size: "Custom Bespoke",
                imageUrl: images[0]!.secureUrl,
              },
              priceOverridePaise: null,
              displayOrder: 0,
            },
            {
              sku: `YB-${cat.code}-${serialNum}-READY`,
              name: `${item.altColor} — Ready Couture S / M`,
              attributes: {
                Color: item.altColor,
                Size: "S / M",
                imageUrl: images[1]!.secureUrl,
              },
              priceOverridePaise: basePricePaise + 400000, // +₹4,000 variant finish option
              displayOrder: 1,
            },
            {
              sku: `YB-${cat.code}-${serialNum}-PLUS`,
              name: `${item.color} — Bridal Couture L / Custom`,
              attributes: {
                Color: item.color,
                Size: "L / Custom Fit",
                imageUrl: images[2]!.secureUrl,
              },
              priceOverridePaise: basePricePaise + 650000,
              displayOrder: 2,
            },
          ];

      const specs: Record<string, string> = {
        Fabric: item.fabric,
        Craftsmanship: item.craft,
        Finish: "Hand-finished by Jaipur & Varanasi karigars",
        Tailoring: "Custom measurements & alterations coordinated via WhatsApp",
        ...(isNewArrival ? { Release: "New Arrival 2026" } : {}),
      };

      const fullDescription = `${item.hook} Crafted exclusively by Yashi Bridal's master artisans in ${item.fabric} with authentic ${item.craft} work, finished in ${item.color} tones with breathable pure lining and bespoke sizing support through our WhatsApp concierge.`;

      const discoveryMeta = deriveFactualDiscoveryFields({
        item,
        catSlug: cat.slug,
        catName: cat.name,
        priceINR: item.priceINR,
        isFeatured,
        idx,
      });

      result.push({
        slug: item.slug,
        name: item.name,
        shortDescription: item.hook,
        fullDescription,
        basePricePaise,
        originalPricePaise,
        categorySlug: cat.slug,
        collectionSlugs: item.cols,
        isFeatured,
        isNewArrival,
        createdAt,
        attributes: {
          Color: item.color,
          Fabric: item.fabric,
          Craft: item.craft,
        },
        ...discoveryMeta,
        specifications: specs,
        images,
        modelUrl:
          isFeatured && idx === 0 && cIdx < 4 ? "/models/bridal-medallion.glb" : null,
        variants,
      });
    });
  });

  return result;
}
