import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCachedCategories,
  getCachedCollections,
  getCachedFilterFacets,
  getPublicCollectionBySlug,
  listPublicProducts,
} from "@/lib/storefront";
import { CatalogueBrowser } from "@/components/products/CatalogueBrowser";
import { CatalogueGridSkeleton } from "@/components/ui/StorefrontSkeletons";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const col = await getPublicCollectionBySlug(slug);
  if (!col) return { title: "Collection Not Found" };
  return {
    title: col.seoTitle || col.name,
    description: col.seoDescription || col.description,
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const resolved = await searchParams;
  const collection = await getPublicCollectionBySlug(slug);
  if (!collection) notFound();

  const flatParams: Record<string, string> = {};
  for (const [k, v] of Object.entries(resolved)) {
    if (typeof v === "string") flatParams[k] = v;
  }
  flatParams.collection = slug;

  const [result, categories, collections, facets] = await Promise.all([
    listPublicProducts(flatParams),
    getCachedCategories(),
    getCachedCollections(false),
    getCachedFilterFacets(),
  ]);

  return (
    <div>
      <section className="bg-[#2C1810] text-white py-12 sm:py-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[#E5C89B] font-semibold mb-2">
            Curated Collection
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium">
            {collection.name}
          </h1>
          {collection.description ? (
            <p className="text-sm sm:text-base text-[#D6D3D1] mt-3 max-w-2xl">
              {collection.description}
            </p>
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
          lockedCollectionSlug={slug}
        />
      </Suspense>
    </div>
  );
}
