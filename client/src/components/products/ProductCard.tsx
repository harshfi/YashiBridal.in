"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Play } from "lucide-react";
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

export function ProductCard({
  product,
  eager = false,
}: {
  product: ProductCardData;
  eager?: boolean;
}) {
  const stillImages = product.images.filter(
    (m) => !isVideoMedia(m.secureUrl, m.format)
  );
  const gallery =
    stillImages.length > 0
      ? stillImages
      : product.images.length > 0
        ? product.images
        : [{ secureUrl: "/images/hero-bridal-atelier.svg", altText: product.name }];

  const [imgIdx, setImgIdx] = useState(0);
  const currentImg = gallery[imgIdx] ?? gallery[0]!;
  const hasVideo = product.images.some((m) => isVideoMedia(m.secureUrl, m.format));
  const imageSrc = buildCloudinaryUrl(currentImg.secureUrl, 800, "4:5");

  const hasValidOriginal =
    product.originalPricePaise !== null &&
    product.originalPricePaise > product.basePricePaise;

  const stepPhoto = (e: React.MouseEvent, delta: -1 | 1) => {
    e.preventDefault();
    e.stopPropagation();
    setImgIdx((prev) => (prev + delta + gallery.length) % gallery.length);
  };

  return (
    <article className="group flex flex-col bg-white border border-[#E7E1D8] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_34px_-12px_rgba(28,25,23,0.12)]">
      <Link
        href={`/products/${product.slug}`}
        className="relative aspect-[4/5] overflow-hidden bg-[#F3EFE9] block"
      >
        <img
          src={imageSrc}
          alt={currentImg.altText || product.name}
          loading={eager ? "eager" : "lazy"}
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

        {gallery.length > 1 ? (
          <>
            <button
              type="button"
              onClick={(e) => stepPhoto(e, -1)}
              aria-label={`Previous photo of ${product.name}`}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/85 hover:bg-white text-[#1C1917] flex items-center justify-center shadow opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => stepPhoto(e, 1)}
              aria-label={`Next photo of ${product.name}`}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/85 hover:bg-white text-[#1C1917] flex items-center justify-center shadow opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <div className="absolute bottom-2.5 inset-x-0 flex justify-center gap-1 pointer-events-none">
              {gallery.slice(0, 5).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1 rounded-full transition-all ${
                    imgIdx === idx ? "w-4 bg-white" : "w-1 bg-white/55"
                  }`}
                />
              ))}
            </div>
          </>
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
