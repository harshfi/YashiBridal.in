"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { buildCloudinaryUrl } from "@repo/utils";

export interface CategoryNavItem {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  _count?: { products: number };
}

interface CategoryNavCarouselProps {
  categories: CategoryNavItem[];
  activeSlug?: string;
}

/**
 * Compact, crawlable horizontal category navigation strip placed directly beneath
 * the main navbar on category pages. Keeps gentle manual scroll + arrows (no aggressive
 * autoplay) and smoothly centers the active category horizontally without jumping page Y.
 */
export function CategoryNavCarousel({
  categories,
  activeSlug,
}: CategoryNavCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const syncScrollControls = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(maxScroll - el.scrollLeft > 10);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const activeItem = el.querySelector<HTMLElement>("[data-active-category='true']");
    if (activeItem) {
      const reducedMotion =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const targetLeft =
        activeItem.offsetLeft - el.clientWidth / 2 + activeItem.clientWidth / 2;
      el.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }

    syncScrollControls();
    el.addEventListener("scroll", syncScrollControls, { passive: true });
    window.addEventListener("resize", syncScrollControls);
    return () => {
      el.removeEventListener("scroll", syncScrollControls);
      window.removeEventListener("resize", syncScrollControls);
    };
  }, [activeSlug, categories.length, syncScrollControls]);

  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = Math.max(220, Math.round(el.clientWidth * 0.6));
    el.scrollBy({
      left: direction * step,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  if (categories.length === 0) return null;

  const isAllActive = !activeSlug;

  return (
    <nav
      aria-label="Category switcher"
      className="bg-[#FAF8F5] border-b border-[#E7E1D8]"
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 relative">
        {canScrollLeft ? (
          <button
            type="button"
            onClick={() => scrollByStep(-1)}
            aria-label="Scroll categories left"
            className="hidden sm:flex absolute left-2 lg:left-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 border border-[#E7E1D8] shadow-sm items-center justify-center text-[#2C1810] hover:border-[#A67C52] hover:bg-[#2C1810] hover:text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        ) : null}

        {canScrollRight ? (
          <button
            type="button"
            onClick={() => scrollByStep(1)}
            aria-label="Scroll categories right"
            className="hidden sm:flex absolute right-2 lg:right-4 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 border border-[#E7E1D8] shadow-sm items-center justify-center text-[#2C1810] hover:border-[#A67C52] hover:bg-[#2C1810] hover:text-white transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : null}

        <div
          ref={trackRef}
          className="flex items-start gap-4 sm:gap-6 overflow-x-auto no-scrollbar py-3.5 sm:px-5 scroll-smooth touch-pan-x"
        >
          {/* All Pieces Option */}
          <Link
            href="/products"
            data-active-category={isAllActive ? "true" : undefined}
            aria-current={isAllActive ? "page" : undefined}
            className="group shrink-0 flex flex-col items-center gap-1.5 w-[74px] sm:w-[84px] text-center"
          >
            <span
              className={`w-13 h-13 sm:w-14 sm:h-14 rounded-full flex items-center justify-center transition-all duration-200 bg-[#2C1810] text-[#E5C89B] ${
                isAllActive
                  ? "ring-2 ring-[#A67C52] ring-offset-2 ring-offset-[#FAF8F5] shadow-sm"
                  : "border border-[#E7E1D8] opacity-90 group-hover:opacity-100 group-hover:ring-1 group-hover:ring-[#A67C52]/60"
              }`}
            >
              <Sparkles className="w-5 h-5" />
            </span>
            <span
              className={`text-[11px] leading-tight line-clamp-2 transition-colors ${
                isAllActive
                  ? "font-semibold text-[#2C1810]"
                  : "font-medium text-[#57534E] group-hover:text-[#1C1917]"
              }`}
            >
              All Pieces
            </span>
            <span
              aria-hidden="true"
              className={`h-0.5 w-4 rounded-full transition-opacity ${
                isAllActive ? "bg-[#A67C52] opacity-100" : "opacity-0"
              }`}
            />
          </Link>

          {/* Dynamic Published Categories */}
          {categories.map((cat) => {
            const isActive = cat.slug === activeSlug;
            return (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                data-active-category={isActive ? "true" : undefined}
                aria-current={isActive ? "page" : undefined}
                className="group shrink-0 flex flex-col items-center gap-1.5 w-[78px] sm:w-[90px] text-center"
              >
                <span
                  className={`relative w-13 h-13 sm:w-14 sm:h-14 rounded-full overflow-hidden bg-[#EDE7DD] transition-all duration-200 ${
                    isActive
                      ? "ring-2 ring-[#A67C52] ring-offset-2 ring-offset-[#FAF8F5] shadow-sm"
                      : "border border-[#E7E1D8] group-hover:border-[#A67C52]"
                  }`}
                >
                  {cat.imageUrl ? (
                    <img
                      src={buildCloudinaryUrl(cat.imageUrl, 400, "1:1")}
                      alt={cat.name}
                      loading="eager"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : null}
                </span>
                <span
                  className={`text-[11px] leading-tight line-clamp-2 transition-colors ${
                    isActive
                      ? "font-semibold text-[#2C1810]"
                      : "font-medium text-[#57534E] group-hover:text-[#1C1917]"
                  }`}
                >
                  {cat.name}
                </span>
                <span
                  aria-hidden="true"
                  className={`h-0.5 w-5 rounded-full transition-all ${
                    isActive ? "bg-[#A67C52] opacity-100" : "opacity-0 group-hover:opacity-40 group-hover:bg-[#A67C52]"
                  }`}
                />
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
