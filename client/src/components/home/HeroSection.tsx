"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, MessageCircle } from "lucide-react";
import { buildCloudinaryUrl, safeCreateWhatsAppLink } from "@repo/utils";
import { Product3DShowcase } from "@/components/three/Product3DShowcase";

export interface HeroSlide {
  imageUrl: string;
  eyebrow: string;
  title: string;
  href: string;
}

interface HeroSectionProps {
  brandName: string;
  headline: string;
  description: string;
  ctaLabel: string;
  secondaryCtaLabel: string;
  heroImageUrl?: string | null;
  heroModelUrl?: string | null;
  whatsappNumber: string;
  slides?: HeroSlide[];
}

export function HeroSection({
  brandName,
  headline,
  description,
  ctaLabel,
  secondaryCtaLabel,
  heroImageUrl,
  heroModelUrl,
  whatsappNumber,
  slides,
}: HeroSectionProps) {
  const slideList: HeroSlide[] =
    slides && slides.length > 0
      ? slides
      : [
          {
            imageUrl: heroImageUrl || "/images/hero-bridal-atelier.svg",
            eyebrow: brandName,
            title: "Explore Bridal Couture",
            href: "/products",
          },
        ];

  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slideList.length <= 1 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (!document.hidden) {
        setActiveSlide((prev) => (prev + 1) % slideList.length);
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [slideList.length, paused]);

  const current = slideList[activeSlide] ?? slideList[0]!;
  const waHref = safeCreateWhatsAppLink(
    whatsappNumber,
    `Hello ${brandName}! I would like to explore your bridal collection.`
  );

  return (
    <section className="relative overflow-hidden border-b border-[#E7E1D8] bg-[#FAF8F5]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Immediate SSR hero copy & CTAs — zero blocking preloaders */}
        <div className="lg:col-span-7 space-y-6">
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--brand-accent)] font-semibold">
            {brandName} · Curated Couture Catalogue
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl xl:text-[4.25rem] leading-[1.06] font-medium text-[#1C1917] tracking-[-0.015em]">
            {headline}
          </h1>
          <p className="text-base sm:text-lg text-[#57534E] leading-relaxed max-w-xl">
            {description}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              href="/products"
              className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-medium text-white transition-all hover:opacity-95"
              style={{ backgroundColor: "var(--brand-primary)" }}
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            {waHref ? (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-medium border border-[#2C1810] text-[#2C1810] hover:bg-[#F3EFE9] transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[var(--brand-accent)]" />
                <span>{secondaryCtaLabel}</span>
              </a>
            ) : null}
          </div>
          <p className="text-xs text-[#78716C] pt-1">
            Browse freely without registration · Order directly with our atelier on WhatsApp
          </p>
        </div>

        {/* Interactive Hero Showcase Carousel */}
        <div
          className="lg:col-span-5 relative"
          role="region"
          aria-roledescription="carousel"
          aria-label="Hero showcase"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div className="relative aspect-[4/5] w-full max-w-md mx-auto lg:max-w-none overflow-hidden bg-[#2C1810] shadow-xl group">
            <img
              src={buildCloudinaryUrl(current.imageUrl, 1200)}
              alt={`${brandName} — ${current.title}`}
              fetchPriority="high"
              className="w-full h-full object-cover transition-opacity duration-500"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />

            {slideList.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveSlide((prev) => (prev - 1 + slideList.length) % slideList.length)
                  }
                  aria-label="Previous hero slide"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 hover:bg-white text-[#1C1917] flex items-center justify-center shadow opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSlide((prev) => (prev + 1) % slideList.length)}
                  aria-label="Next hero slide"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 hover:bg-white text-[#1C1917] flex items-center justify-center shadow opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            ) : null}

            <div className="absolute right-4 bottom-4 left-4 md:left-52 flex items-end justify-between gap-2 text-white">
              <Link href={current.href} className="min-w-0 hover:underline">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#E5C89B]">
                  {current.eyebrow}
                </p>
                <p className="font-editorial text-lg leading-tight truncate">
                  {current.title}
                </p>
              </Link>
              {slideList.length > 1 ? (
                <div className="flex items-center gap-1.5 shrink-0 pb-1">
                  {slideList.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`Hero slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all ${
                        activeSlide === idx
                          ? "w-5 bg-[#E5C89B]"
                          : "w-1.5 bg-white/55 hover:bg-white"
                      }`}
                    />
                  ))}
                </div>
              ) : null}
            </div>

            {heroModelUrl ? (
              <div className="hidden md:block absolute bottom-4 left-4 w-40 h-40 shadow-2xl border border-[#E7E1D8] bg-[#FAF8F5]">
                <Product3DShowcase
                  modelUrl={heroModelUrl}
                  posterUrl={heroImageUrl || "/images/hero-bridal-atelier.svg"}
                  altText="Interactive 3D Atelier Crest"
                  className="w-full h-full"
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
