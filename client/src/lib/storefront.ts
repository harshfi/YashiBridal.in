import { unstable_cache } from "next/cache";
import { STOREFRONT_CACHE_TAGS } from "@repo/config";
import {
  discoverProducts,
  getHomepageSections,
  getPublicCategoryBySlug,
  getPublicCollectionBySlug,
  getPublicProductBySlug,
  getStoreSettings,
  listPublicCategories,
  listPublicCollections,
  listPublicFilterFacets,
  listPublicProducts,
  searchCatalogueAutocompleteEnhanced,
} from "@repo/services";

export function searchParamsToQueryRecord(
  resolved: Record<string, string | string[] | undefined>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(resolved)) {
    if (Array.isArray(v)) {
      out[k] = v;
    } else if (typeof v === "string") {
      out[k] = v;
    }
  }
  return out;
}

export const getCachedStoreSettings = unstable_cache(
  async () => getStoreSettings(),
  ["store-settings-v2"],
  { revalidate: 60, tags: [STOREFRONT_CACHE_TAGS.SETTINGS] }
);

export const getCachedHomepageSections = unstable_cache(
  async () => getHomepageSections(),
  ["homepage-sections"],
  { revalidate: 300, tags: [STOREFRONT_CACHE_TAGS.HOMEPAGE] }
);

export const getCachedCategories = unstable_cache(
  async () => listPublicCategories(),
  ["public-categories"],
  { revalidate: 300, tags: [STOREFRONT_CACHE_TAGS.CATEGORIES] }
);

export const getCachedCollections = unstable_cache(
  async (featuredOnly = false) => listPublicCollections(featuredOnly),
  ["public-collections"],
  { revalidate: 300, tags: [STOREFRONT_CACHE_TAGS.COLLECTIONS] }
);

export const getCachedFeaturedProducts = unstable_cache(
  async () => discoverProducts({ featured: "true", sort: "featured", page: 1, pageSize: 20 }),
  ["featured-products"],
  { revalidate: 300, tags: [STOREFRONT_CACHE_TAGS.PRODUCTS] }
);

export const getCachedNewestProducts = unstable_cache(
  async () => discoverProducts({ sort: "newest", page: 1, pageSize: 12 }),
  ["newest-products"],
  { revalidate: 300, tags: [STOREFRONT_CACHE_TAGS.PRODUCTS] }
);

export const getCachedFilterFacets = unstable_cache(
  async () => listPublicFilterFacets(),
  ["public-filter-facets-v3"],
  { revalidate: 300, tags: [STOREFRONT_CACHE_TAGS.PRODUCTS] }
);

export {
  discoverProducts,
  getPublicCategoryBySlug,
  getPublicCollectionBySlug,
  getPublicProductBySlug,
  listPublicProducts,
  searchCatalogueAutocompleteEnhanced,
};
