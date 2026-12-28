import React from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { safeCreateWhatsAppLink } from "@repo/utils";
import { Product3DShowcase } from "@/components/three/Product3DShowcase";

interface HeroSectionProps {
  brandName: string;
  headline: string;
  description: string;
  ctaLabel: string;
  secondaryCtaLabel: string;
  heroImageUrl?: string | null;
  heroModelUrl?: string | null;
  whatsappNumber: string;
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
}: HeroSectionProps) {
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

        {/* Visual showcase: static LCP image or progressive 3D ornament */}
        <div className="lg:col-span-5 relative">
          <div className="relative aspect-[4/5] w-full max-w-md mx-auto lg:max-w-none overflow-hidden bg-[#2C1810] shadow-xl">
            <img
              src={heroImageUrl || "/images/hero-bridal-atelier.svg"}
              alt={`${brandName} Hero Showcase`}
              fetchPriority="high"
              className="w-full h-full object-cover"
            />
            {heroModelUrl ? (
              <div className="hidden md:block absolute bottom-4 left-4 w-44 h-44 shadow-2xl border border-[#E7E1D8] bg-[#FAF8F5]">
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
