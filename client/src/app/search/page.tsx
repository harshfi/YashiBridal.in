import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  discoverProducts,
  getCachedCategories,
  getCachedCollections,
  getCachedFilterFacets,
  searchCatalogueAutocompleteEnhanced,
  searchParamsToQueryRecord,
} from "@/lib/storefront";
import { CatalogueBrowser } from "@/components/products/CatalogueBrowser";
import { CatalogueGridSkeleton } from "@/components/ui/StorefrontSkeletons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search Catalogue",
  alternates: { canonical: "/products" },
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

  const queryRecord = searchParamsToQueryRecord(resolved);
  if (q && !queryRecord.search) queryRecord.search = q;
  if (q && !queryRecord.sort) queryRecord.sort = "relevance";

  const [result, suggestions, categories, collections, facets] = await Promise.all([
    discoverProducts(queryRecord),
    q ? searchCatalogueAutocompleteEnhanced(q) : Promise.resolve(null),
    getCachedCategories(),
    getCachedCollections(false),
    getCachedFilterFacets(),
  ]);

  return (
    <div>
      <section className="bg-[#F3EFE9] border-b border-[#E7E1D8] py-10">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)] font-semibold">
              Bridal Atelier Discovery
            </p>
            <p className="text-xs text-[#78716C]">
              {result.total} matching {result.total === 1 ? "piece" : "pieces"}
            </p>
          </div>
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
          discoveryFacets={result.facets}
          parsedIntent={result.parsedIntent}
          didYouMean={result.didYouMean}
          relatedCategories={result.relatedCategories}
        />
      </Suspense>
    </div>
  );
}
