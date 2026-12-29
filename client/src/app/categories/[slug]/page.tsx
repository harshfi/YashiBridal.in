import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  discoverProducts,
  getCachedCategories,
  getCachedCollections,
  getCachedFilterFacets,
  getPublicCategoryBySlug,
  searchParamsToQueryRecord,
} from "@/lib/storefront";
import { CatalogueBrowser } from "@/components/products/CatalogueBrowser";
import { CategoryNavCarousel } from "@/components/categories/CategoryNavCarousel";
import { CatalogueGridSkeleton } from "@/components/ui/StorefrontSkeletons";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await searchParams;
  const cat = await getPublicCategoryBySlug(slug);
  if (!cat) return { title: "Category Not Found" };
  const hasFilterQuery = Object.keys(resolved).length > 0;
  return {
    title: cat.seoTitle || cat.name,
    description: cat.seoDescription || cat.description,
    alternates: { canonical: `/categories/${slug}` },
    ...(hasFilterQuery ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const resolved = await searchParams;
  const category = await getPublicCategoryBySlug(slug);
  if (!category) notFound();

  const queryRecord = searchParamsToQueryRecord(resolved);
  queryRecord.category = slug;
  queryRecord.categories = [slug];

  const [result, categories, collections, facets] = await Promise.all([
    discoverProducts(queryRecord),
    getCachedCategories(),
    getCachedCollections(false),
    getCachedFilterFacets(),
  ]);

  return (
    <div>
      <CategoryNavCarousel categories={categories} activeSlug={slug} />

      <section className="bg-[#F3EFE9] border-b border-[#E7E1D8] py-8 sm:py-10">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)] font-semibold mb-1.5">
            Category
          </p>
          <h1 className="font-editorial text-3xl sm:text-5xl font-medium text-[#1C1917]">
            {category.name}
          </h1>
          {category.description ? (
            <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-2xl">
              {category.description}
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
          discoveryFacets={result.facets}
          parsedIntent={result.parsedIntent}
          didYouMean={result.didYouMean}
          relatedCategories={result.relatedCategories}
          lockedCategorySlug={slug}
        />
      </Suspense>
    </div>
  );
}
