import React from "react";
import Link from "next/link";
import { ArrowUpRight, Play } from "lucide-react";
import { buildCloudinaryUrl, formatINR, isVideoMedia } from "@repo/utils";

export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  basePricePaise: number;
  originalPricePaise: number | null;
  category: { name: string; slug: string };
  images: Array<{ secureUrl: string; altText: string; format?: string }>;
  variants: Array<{ id: string; name: string }>;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const primaryImage =
    product.images.find((m) => !isVideoMedia(m.secureUrl, m.format)) ??
    product.images[0];
  const hasVideo = product.images.some((m) => isVideoMedia(m.secureUrl, m.format));
  const imageSrc = primaryImage
    ? buildCloudinaryUrl(primaryImage.secureUrl, 800)
    : "/images/hero-bridal-atelier.svg";

  const hasValidOriginal =
    product.originalPricePaise !== null &&
    product.originalPricePaise > product.basePricePaise;

  return (
    <article className="group flex flex-col bg-white border border-[#E7E1D8] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_34px_-12px_rgba(28,25,23,0.12)]">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[4/5] overflow-hidden bg-[#F3EFE9] block"
      >
        <img
          src={imageSrc}
          alt={primaryImage?.altText || product.name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-[#57534E]">
          {product.category.name}
        </span>
        {hasVideo ? (
          <span className="absolute top-3 right-3 bg-[#2C1810]/85 text-[#FAF8F5] backdrop-blur-sm px-2 py-1 text-[10px] uppercase tracking-[0.14em] inline-flex items-center gap-1">
            <Play className="w-2.5 h-2.5 fill-current" />
            Video
          </span>
        ) : null}
      </Link>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <Link href={`/products/${product.slug}`}>
            <h3 className="font-editorial text-xl font-medium text-[#1C1917] group-hover:text-[var(--brand-accent)] transition-colors leading-snug">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-[#78716C] line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>
        </div>

        <div className="pt-3 border-t border-[#F3EFE9] flex items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-base font-semibold text-[#1C1917]">
                {formatINR(product.basePricePaise)}
              </span>
              {hasValidOriginal ? (
                <span className="text-xs text-[#78716C] line-through">
                  {formatINR(product.originalPricePaise!)}
                </span>
              ) : null}
            </div>
            {product.variants.length > 0 ? (
              <p className="text-[11px] text-[#78716C] mt-0.5">
                {product.variants.length} {product.variants.length === 1 ? "option" : "options"}
              </p>
            ) : null}
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.12em] font-semibold text-[#2C1810] hover:text-[var(--brand-accent)] transition-colors"
          >
            View
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
