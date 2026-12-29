import React, { Suspense } from "react";
import type { Metadata } from "next";
import {
  discoverProducts,
  getCachedCategories,
  getCachedCollections,
  getCachedFilterFacets,
  searchParamsToQueryRecord,
} from "@/lib/storefront";
import { CatalogueBrowser } from "@/components/products/CatalogueBrowser";
import { CatalogueGridSkeleton } from "@/components/ui/StorefrontSkeletons";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const resolved = await searchParams;
  const hasFilterQuery = Object.keys(resolved).length > 0;
  return {
    title: "Catalogue",
    description:
      "Explore handcrafted bridal lehengas, Banarasi sarees, reception gowns, and trousseau ensembles. Order directly on WhatsApp.",
    alternates: { canonical: "/products" },
    ...(hasFilterQuery ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const queryRecord = searchParamsToQueryRecord(resolved);

  const [result, categories, collections, facets] = await Promise.all([
    discoverProducts(queryRecord),
    getCachedCategories(),
    getCachedCollections(false),
    getCachedFilterFacets(),
  ]);

  return (
    <div>
      <section className="bg-[#F3EFE9] border-b border-[#E7E1D8] py-10 sm:py-14">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)] font-semibold mb-2">
            Curated Catalogue
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#1C1917]">
            All Couture Pieces
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-2xl">
            Filter by silhouette, colour swatch, fabric weave, embroidery, or occasion. Open
            any piece to select your preferred option and send an instant enquiry via WhatsApp.
          </p>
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
