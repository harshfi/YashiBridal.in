import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buildCloudinaryUrl } from "@repo/utils";
import { getCachedCollections } from "@/lib/storefront";
import { InfiniteCarousel } from "@/components/ui/InfiniteCarousel";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Collections",
  description: "Explore curated bridal capsules and seasonal edits.",
};

export default async function CollectionsIndexPage() {
  const collections = await getCachedCollections(false);
  const featured = collections.filter((c) => c.isFeatured);
  const featuredPool = featured.length > 0 ? featured : collections;

  return (
    <div>
      <section className="bg-[#2C1810] text-white py-12 sm:py-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[#E5C89B] font-semibold mb-2">
            Curated Edits
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium">
            Bridal & Trousseau Collections
          </h1>
          <p className="text-sm sm:text-base text-[#D6D3D1] mt-2 max-w-2xl">
            Seasonal stories crafted by master weavers and zardozi artisans.
          </p>
        </div>
      </section>

      {featuredPool.length > 0 ? (
        <section className="bg-[#F3EFE9] border-b border-[#E7E1D8] py-12 sm:py-16">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#1C1917] mb-6">
              Featured Collections
            </h2>
            <InfiniteCarousel
              label="Featured Collections Spotlight"
              mode="marquee"
              direction="right"
              speedPxPerSec={32}
              itemClassName="w-[80cqw] sm:w-[46cqw] lg:w-[29.5cqw] shrink-0"
            >
              {featuredPool.map((col) => (
                <Link
                  key={col.id}
                  href={`/collections/${col.slug}`}
                  className="group relative aspect-[4/5] block overflow-hidden bg-[#2C1810] border border-[#E7E1D8]"
                >
                  {col.imageUrl ? (
                    <img
                      src={buildCloudinaryUrl(col.imageUrl, 800, "4:5")}
                      alt={col.name}
                      loading="eager"
                      className="w-full h-full object-cover opacity-85 transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6 text-white space-y-2">
                    <span className="text-[11px] uppercase tracking-[0.18em] text-[#E5C89B]">
                      Featured · {col._count.products} Pieces
                    </span>
                    <h3 className="font-editorial text-2xl sm:text-3xl font-medium">
                      {col.name}
                    </h3>
                    {col.description ? (
                      <p className="text-xs text-[#E7E1D8] line-clamp-2">{col.description}</p>
                    ) : null}
                  </div>
                </Link>
              ))}
            </InfiniteCarousel>
          </div>
        </section>
      ) : null}

      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
        <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#1C1917] mb-8">
          All Seasonal Capsules
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {collections.map((col) => (
            <Link
              key={col.id}
              href={`/collections/${col.slug}`}
              className="group relative aspect-[4/5] overflow-hidden bg-[#2C1810] border border-[#E7E1D8]"
            >
              {col.imageUrl ? (
                <img
                  src={buildCloudinaryUrl(col.imageUrl, 800, "4:5")}
                  alt={col.name}
                  loading="lazy"
                  className="w-full h-full object-cover opacity-85 transition-transform duration-700 group-hover:scale-105"
                />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white space-y-2">
                <span className="text-[11px] uppercase tracking-[0.18em] text-[#E5C89B]">
                  {col._count.products} Pieces
                </span>
                <h3 className="font-editorial text-2xl sm:text-3xl font-medium">
                  {col.name}
                </h3>
                {col.description ? (
                  <p className="text-xs text-[#E7E1D8] line-clamp-2">{col.description}</p>
                ) : null}
                <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#E5C89B] pt-1">
                  View Collection <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
