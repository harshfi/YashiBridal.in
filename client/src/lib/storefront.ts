import { unstable_cache } from "next/cache";
import { STOREFRONT_CACHE_TAGS } from "@repo/config";
import {
  getHomepageSections,
  getPublicCategoryBySlug,
  getPublicCollectionBySlug,
  getPublicProductBySlug,
  getStoreSettings,
  listPublicCategories,
  listPublicCollections,
  listPublicFilterFacets,
  listPublicProducts,
} from "@repo/services";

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
  async () => listPublicProducts({ featured: "true", sort: "featured", page: 1, pageSize: 20 }),
  ["featured-products"],
  { revalidate: 300, tags: [STOREFRONT_CACHE_TAGS.PRODUCTS] }
);

export const getCachedNewestProducts = unstable_cache(
  async () => listPublicProducts({ sort: "newest", page: 1, pageSize: 12 }),
  ["newest-products"],
  { revalidate: 300, tags: [STOREFRONT_CACHE_TAGS.PRODUCTS] }
);

export const getCachedFilterFacets = unstable_cache(
  async () => listPublicFilterFacets(),
  ["public-filter-facets-v2"],
  { revalidate: 300, tags: [STOREFRONT_CACHE_TAGS.PRODUCTS] }
);

export {
  getPublicCategoryBySlug,
  getPublicCollectionBySlug,
  getPublicProductBySlug,
  listPublicProducts,
};

