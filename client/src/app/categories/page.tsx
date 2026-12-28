import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buildCloudinaryUrl } from "@repo/utils";
import { getCachedCategories, getCachedStoreSettings } from "@/lib/storefront";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Categories",
  description:
    "Browse bridal lehengas, Banarasi sarees, reception gowns, trousseau anarkalis, and heritage dupattas.",
};

export default async function CategoriesIndexPage() {
  const [categories, settings] = await Promise.all([
    getCachedCategories(),
    getCachedStoreSettings(),
  ]);

  return (
    <div>
      <section className="bg-[#F3EFE9] border-b border-[#E7E1D8] py-12 sm:py-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)] font-semibold mb-2">
            Silhouettes & Weaves
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium text-[#1C1917]">
            Shop by Category
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-2xl">
            Explore {settings.brandName}&apos;s curated silhouettes across bridal couture, handloom
            Banarasi weaves, reception gowns, and trousseau essentials.
          </p>
        </div>
      </section>

      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="group bg-white border border-[#E7E1D8] overflow-hidden flex flex-col hover:border-[var(--brand-accent)] transition-all hover:-translate-y-1 hover:shadow-[0_14px_34px_-12px_rgba(28,25,23,0.12)]"
            >
              <div className="aspect-[4/5] bg-[#F3EFE9] overflow-hidden relative">
                {cat.imageUrl ? (
                  <img
                    src={buildCloudinaryUrl(cat.imageUrl, 800)}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                ) : null}
                <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-[#57534E]">
                  {cat._count.products} {cat._count.products === 1 ? "Piece" : "Pieces"}
                </span>
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <h2 className="font-editorial text-2xl font-medium text-[#1C1917] group-hover:text-[var(--brand-accent)] transition-colors">
                    {cat.name}
                  </h2>
                  {cat.description ? (
                    <p className="text-sm text-[#57534E] line-clamp-2 leading-relaxed">
                      {cat.description}
                    </p>
                  ) : null}
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] font-semibold text-[#2C1810]">
                  Explore {cat.name} <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
