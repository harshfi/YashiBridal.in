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
  title: "Catalogue",
  description:
    "Explore handcrafted bridal lehengas, Banarasi sarees, reception gowns, and trousseau ensembles. Order directly on WhatsApp.",
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const flatParams: Record<string, string> = {};
  for (const [k, v] of Object.entries(resolved)) {
    if (typeof v === "string") flatParams[k] = v;
  }

  const [result, categories, collections, facets] = await Promise.all([
    listPublicProducts(flatParams),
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
            Filter by silhouette, palette, or fabric. Open any piece to select your preferred
            option and send an instant enquiry via WhatsApp.
          </p>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="max-w-[1360px] mx-auto px-4 py-12 text-sm text-[#78716C]">
            Loading catalogue...
          </div>
        }
      >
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
