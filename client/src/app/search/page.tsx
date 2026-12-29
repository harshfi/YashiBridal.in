import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  getCachedCategories,
  getCachedCollections,
  getCachedFilterFacets,
  listPublicProducts,
} from "@/lib/storefront";
import { searchCatalogueAutocomplete } from "@repo/services";
import { CatalogueBrowser } from "@/components/products/CatalogueBrowser";
import { CatalogueGridSkeleton } from "@/components/ui/StorefrontSkeletons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search Catalogue",
  robots: { index: false, follow: true },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const q =
    typeof resolved.q === "string"
      ? resolved.q
      : typeof resolved.search === "string"
        ? resolved.search
        : "";

  const flatParams: Record<string, string> = {};
  for (const [k, v] of Object.entries(resolved)) {
    if (typeof v === "string") flatParams[k] = v;
  }
  if (q && !flatParams.search) flatParams.search = q;
  if (q && !flatParams.sort) flatParams.sort = "relevance";

  const [result, suggestions, categories, collections, facets] = await Promise.all([
    listPublicProducts(flatParams),
    q ? searchCatalogueAutocomplete(q) : Promise.resolve(null),
    getCachedCategories(),
    getCachedCollections(false),
    getCachedFilterFacets(),
  ]);

  return (
    <div>
      <section className="bg-[#F3EFE9] border-b border-[#E7E1D8] py-10">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 space-y-4">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)] font-semibold">
            Elastic Catalogue Search
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1C1917]">
            {q ? `Results for “${q}”` : "Search Our Couture Catalogue"}
          </h1>
          {suggestions &&
          (suggestions.categories.length > 0 || suggestions.collections.length > 0) ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-[#78716C] mr-1">Matching sections:</span>
              {suggestions.categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/categories/${c.slug}`}
                  className="px-3 py-1 text-xs bg-white border border-[#E7E1D8] text-[#1C1917] hover:border-[#A67C52]"
                >
                  {c.name} ({c.productCount})
                </Link>
              ))}
              {suggestions.collections.map((c) => (
                <Link
                  key={c.id}
                  href={`/collections/${c.slug}`}
                  className="px-3 py-1 text-xs bg-[#2C1810] text-white hover:opacity-90"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <Suspense fallback={<CatalogueGridSkeleton count={6} />}>
        <CatalogueBrowser
          products={result.items}
          total={result.total}
          page={result.page}
          totalPages={result.totalPages}
          categories={categories.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
          collections={collections.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))}
          facets={facets}
        />
      </Suspense>
    </div>
  );
}
