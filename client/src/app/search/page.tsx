import React, { Suspense } from "react";
import type { Metadata } from "next";
import {
  getCachedCategories,
  getCachedCollections,
  getCachedFilterFacets,
  listPublicProducts,
} from "@/lib/storefront";
import { CatalogueBrowser } from "@/components/products/CatalogueBrowser";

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
  const q = typeof resolved.q === "string" ? resolved.q : typeof resolved.search === "string" ? resolved.search : "";

  const flatParams: Record<string, string> = {};
  for (const [k, v] of Object.entries(resolved)) {
    if (typeof v === "string") flatParams[k] = v;
  }
  if (q && !flatParams.search) flatParams.search = q;

  const [result, categories, collections, facets] = await Promise.all([
    listPublicProducts(flatParams),
    getCachedCategories(),
    getCachedCollections(false),
    getCachedFilterFacets(),
  ]);

  return (
    <div>
      <section className="bg-[#F3EFE9] border-b border-[#E7E1D8] py-10">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)] font-semibold mb-2">
            Catalogue Search
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1C1917]">
            {q ? `Results for “${q}”` : "Search Our Couture Catalogue"}
          </h1>
        </div>
      </section>

      <Suspense fallback={<div className="p-12 text-sm">Searching...</div>}>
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
