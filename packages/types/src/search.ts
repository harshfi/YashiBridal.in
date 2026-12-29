export type SearchEngineMode = "elasticsearch" | "postgres_fallback";

export interface ColorSwatchFacet {
  shadeName: string;
  slug: string;
  colorFamily: string;
  hexPrimary: string;
  hexSecondary?: string | null;
  isDualTone: boolean;
  isMetallic: boolean;
  isMulticolour: boolean;
  paletteTone: string;
  count: number;
}

export interface FacetBucket {
  value: string;
  label: string;
  count: number;
  slug?: string;
}

export interface SearchPriceRangeBucket {
  key: string;
  label: string;
  minPaise?: number;
  maxPaise?: number;
  count: number;
}

export interface SearchFacetsSummary {
  categories: FacetBucket[];
  collections: FacetBucket[];
  colorFamilies: FacetBucket[];
  shades: ColorSwatchFacet[];
  fabrics: FacetBucket[];
  embroidery: FacetBucket[];
  occasions: FacetBucket[];
  styles: FacetBucket[];
  motifs: FacetBucket[];
  embellishmentLevels: FacetBucket[];
  sizes: FacetBucket[];
  customizationOptions: FacetBucket[];
  priceRanges: SearchPriceRangeBucket[];
  featuredCount: number;
  newArrivalsCount: number;
  discountedCount: number;
  minPricePaise: number;
  maxPricePaise: number;
}

export interface ParsedIntentHighlight {
  type:
    | "colorFamily"
    | "shade"
    | "fabric"
    | "embroidery"
    | "occasion"
    | "style"
    | "motif"
    | "embellishment"
    | "paletteTone"
    | "category"
    | "price"
    | "sku";
  value: string;
  label: string;
  hex?: string;
}

export interface ParsedBridalIntent {
  rawQuery: string;
  normalizedQuery: string;
  expandedTerms: string[];
  residualTokens: string[];
  extractedColorFamilies: string[];
  extractedShades: string[];
  extractedFabrics: string[];
  extractedEmbroidery: string[];
  extractedOccasions: string[];
  extractedStyles: string[];
  extractedMotifs: string[];
  extractedEmbellishmentLevels: string[];
  extractedPaletteTones: string[];
  extractedCategorySlugs: string[];
  extractedSku?: string;
  minPricePaise?: number;
  maxPricePaise?: number;
  highlights: ParsedIntentHighlight[];
}

export interface SearchDiscoveryResult<TProduct> {
  items: TProduct[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  engine: SearchEngineMode;
  latencyMs: number;
  parsedIntent: ParsedBridalIntent;
  didYouMean: string | null;
  relatedCategories: Array<{
    id: string;
    name: string;
    slug: string;
    productCount: number;
  }>;
  facets: SearchFacetsSummary;
}

export interface SearchAutocompleteProductHit {
  id: string;
  slug: string;
  name: string;
  categoryName: string;
  basePricePaise: number;
  originalPricePaise: number | null;
  primaryShade: string | null;
  primaryColorHex: string | null;
  secondaryColorHex: string | null;
  isDualTone: boolean;
  isMulticolour: boolean;
  imageUrl: string;
}

export interface SearchAutocompleteResult {
  query: string;
  engine: SearchEngineMode;
  latencyMs: number;
  didYouMean: string | null;
  parsedIntent: ParsedBridalIntent;
  categories: Array<{ id: string; name: string; slug: string; productCount: number }>;
  collections: Array<{ id: string; name: string; slug: string }>;
  attributes: Array<{ label: string; facet: "color" | "fabric" | "craft" | "occasion" }>;
  suggestedShades: ColorSwatchFacet[];
  suggestedFabrics: FacetBucket[];
  suggestedCrafts: FacetBucket[];
  popularSearches: Array<{ query: string; count: number }>;
  products: SearchAutocompleteProductHit[];
}

export interface ProductSearchDocument {
  id: string;
  slug: string;
  name: string;
  nameSuggest: string;
  skuList: string[];
  shortDescription: string;
  fullDescription: string;
  basePricePaise: number;
  originalPricePaise: number | null;
  hasDiscount: boolean;
  discountPercent: number;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  collectionIds: string[];
  collectionSlugs: string[];
  collectionNames: string[];
  primaryColorFamily: string | null;
  primaryShade: string | null;
  primaryColorHex: string | null;
  secondaryShade: string | null;
  secondaryColorHex: string | null;
  metallicAccent: string | null;
  isDualTone: boolean;
  isMulticolour: boolean;
  paletteTone: string | null;
  shades: string[];
  colorFamilies: string[];
  fabrics: string[];
  embroideryTechniques: string[];
  occasions: string[];
  styles: string[];
  motifs: string[];
  embellishmentLevel: string | null;
  silhouette: string | null;
  neckline: string | null;
  sleeveStyle: string | null;
  borderStyle: string | null;
  customizationAvailable: boolean;
  variantColors: string[];
  variantSizes: string[];
  isActive: boolean;
  isArchived: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  has3dModel: boolean;
  searchPopularityScore: number;
  primaryImageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface SearchRelevanceHitDebug {
  productId: string;
  slug: string;
  name: string;
  categoryName: string;
  primaryShade: string | null;
  basePricePaise: number;
  score: number;
  matchedFields: string[];
}

export interface AdminSearchOverview {
  engineState: {
    configured: boolean;
    reachable: boolean;
    activeEngine: SearchEngineMode;
    aliasName: string;
    activeIndexName: string | null;
    indexedDocCount: number;
    dbActiveProductCount: number;
    lastSyncAt: string | null;
    lastFullReindexAt: string | null;
    lastStatus: string;
    lastError: string | null;
    lastQueryLatencyMs: number | null;
    pendingJobs: number;
    failedJobs: number;
  };
  analytics: {
    totalSearches: number;
    zeroResultCount: number;
    searchToProductClickRate: number;
    searchToWhatsAppRate: number;
    topSearches: Array<{ query: string; count: number; avgResults: number }>;
    zeroResultSearches: Array<{ query: string; count: number; lastSearchedAt: string }>;
  };
  recentJobs: Array<{
    id: string;
    entityType: string;
    entityId: string;
    operation: string;
    status: string;
    attemptCount: number;
    lastError: string | null;
    createdAt: string;
    completedAt: string | null;
  }>;
}
