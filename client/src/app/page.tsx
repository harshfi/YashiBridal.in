import React from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import {
  buildCloudinaryUrl,
  formatINR,
  isVideoMedia,
  safeCreateWhatsAppLink,
} from "@repo/utils";
import {
  getCachedCategories,
  getCachedCollections,
  getCachedFeaturedProducts,
  getCachedHomepageSections,
  getCachedNewestProducts,
  getCachedStoreSettings,
} from "@/lib/storefront";
import { HeroSection, type HeroSlide } from "@/components/home/HeroSection";
import { InfiniteCarousel } from "@/components/ui/InfiniteCarousel";
import { ProductCard } from "@/components/products/ProductCard";
import { Product3DShowcase } from "@/components/three/Product3DShowcase";
import { RevealSection } from "@/components/animations/RevealSection";

export const revalidate = 300;

export default async function HomePage() {
  const [
    settings,
    sections,
    categories,
    collections,
    featuredResult,
    newestResult,
  ] = await Promise.all([
    getCachedStoreSettings(),
    getCachedHomepageSections(),
    getCachedCategories(),
    getCachedCollections(true),
    getCachedFeaturedProducts(),
    getCachedNewestProducts(),
  ]);

  const orderedSections = sections.filter((s) => s.isVisible);
  const featuredProducts = featuredResult.items;
  const newestProducts = newestResult.items;
  const spotlightProduct =
    featuredProducts.find((p) => p.model3d) ?? featuredProducts[0] ?? newestProducts[0];

  const promo = (settings.promotionalBanner ?? {}) as {
    enabled?: boolean;
    eyebrow?: string;
    title?: string;
    subtitle?: string;
    ctaLabel?: string;
    ctaHref?: string;
  };

  const whatsappHref = safeCreateWhatsAppLink(
    settings.whatsappEnquiryNumber,
    `Hello ${settings.brandName}! I would like assistance choosing an outfit.`
  );

  const heroSlides: HeroSlide[] = [
    ...(settings.heroImageUrl
      ? [
          {
            imageUrl: settings.heroImageUrl,
            eyebrow: settings.brandName,
            title: "Jaipur Bridal Atelier",
            href: "/products",
          },
        ]
      : []),
    ...collections.slice(0, 4).map((c) => ({
      imageUrl: c.imageUrl || "/images/hero-bridal-atelier.svg",
      eyebrow: "Featured Collection",
      title: c.name,
      href: `/collections/${c.slug}`,
    })),
  ];

  const renderSection = (section: (typeof orderedSections)[number]) => {
    switch (section.sectionType) {
      case "HERO":
        return (
          <HeroSection
            key={section.id}
            brandName={settings.brandName}
            headline={settings.heroHeadline}
            description={settings.heroDescription}
            ctaLabel={settings.heroCtaLabel}
            secondaryCtaLabel={settings.heroSecondaryCtaLabel}
            heroImageUrl={settings.heroImageUrl}
            heroModelUrl={settings.heroModelUrl}
            whatsappNumber={settings.whatsappEnquiryNumber}
            slides={heroSlides}
          />
        );

      case "FEATURED_COLLECTIONS":
        if (collections.length === 0) return null;
        return (
          <section
            key={section.id}
            className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16"
          >
            <RevealSection>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)] font-semibold mb-2">
                    Curated Capsules
                  </p>
                  <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1C1917]">
                    {section.title}
                  </h2>
                  {section.subtitle ? (
                    <p className="text-sm text-[#57534E] mt-2 max-w-xl">{section.subtitle}</p>
                  ) : null}
                </div>
                <Link
                  href="/collections"
                  className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] font-semibold text-[#2C1810] hover:text-[var(--brand-accent)]"
                >
                  Explore All Collections <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <InfiniteCarousel
                label="Featured Collections"
                mode="marquee"
                direction="left"
                speedPxPerSec={32}
                itemClassName="w-[78cqw] sm:w-[45cqw] lg:w-[30cqw] shrink-0"
              >
                {collections.map((col) => (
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
                        {col._count.products} Pieces
                      </span>
                      <h3 className="font-editorial text-2xl sm:text-3xl font-medium">
                        {col.name}
                      </h3>
                      <p className="text-xs text-[#E7E1D8] line-clamp-2">{col.description}</p>
                    </div>
                  </Link>
                ))}
              </InfiniteCarousel>
            </RevealSection>
          </section>
        );

      case "SHOP_BY_CATEGORY":
        if (categories.length === 0) return null;
        return (
          <section
            key={section.id}
            className="bg-[#F3EFE9] border-y border-[#E7E1D8] py-12 sm:py-16"
          >
            <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
              <RevealSection>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)] font-semibold mb-2">
                      Silhouettes & Weaves
                    </p>
                    <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1C1917]">
                      {section.title}
                    </h2>
                  </div>
                  <Link
                    href="/categories"
                    className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] font-semibold text-[#2C1810] hover:text-[var(--brand-accent)]"
                  >
                    Browse All Categories <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <InfiniteCarousel
                  label="Shop by Category"
                  mode="marquee"
                  direction="right"
                  speedPxPerSec={28}
                  itemClassName="w-[72cqw] sm:w-[41cqw] md:w-[29.5cqw] lg:w-[23.5cqw] shrink-0"
                >
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/categories/${cat.slug}`}
                      className="group bg-white border border-[#E7E1D8] p-4 flex flex-col justify-between gap-4 hover:border-[var(--brand-accent)] transition-colors h-full"
                    >
                      <div className="aspect-[4/5] overflow-hidden bg-[#FAF8F5]">
                        {cat.imageUrl ? (
                          <img
                            src={buildCloudinaryUrl(cat.imageUrl, 800, "4:5")}
                            alt={cat.name}
                            loading="eager"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : null}
                      </div>
                      <div>
                        <h3 className="font-editorial text-lg font-medium text-[#1C1917]">
                          {cat.name}
                        </h3>
                        <p className="text-xs text-[#78716C] mt-0.5">
                          {cat._count.products} pieces
                        </p>
                      </div>
                    </Link>
                  ))}
                </InfiniteCarousel>
              </RevealSection>
            </div>
          </section>
        );

      case "FEATURED_PRODUCTS":
        if (featuredProducts.length === 0) return null;
        return (
          <section
            key={section.id}
            className="bg-gradient-to-b from-white via-[#FAF8F5] to-[#F3EFE9]/70 py-12 sm:py-16 border-b border-[#E7E1D8]"
          >
            <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10">
              <RevealSection>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                  <div>
                    <div className="inline-flex items-center gap-2.5 mb-2">
                      <span className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)] font-semibold">
                        Atelier Selection
                      </span>
                      <span className="px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] bg-[#2C1810] text-[#E5C89B]">
                        {featuredProducts.length} Featured Pieces
                      </span>
                    </div>
                    <h2 className="font-editorial text-3xl sm:text-5xl font-medium text-[#1C1917]">
                      {section.title}
                    </h2>
                    {section.subtitle ? (
                      <p className="text-sm sm:text-base text-[#57534E] mt-2 max-w-2xl">
                        {section.subtitle}
                      </p>
                    ) : null}
                  </div>
                  <Link
                    href="/products?featured=true"
                    className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] font-semibold text-[#2C1810] hover:text-[var(--brand-accent)]"
                  >
                    Explore All Featured <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <InfiniteCarousel
                  label="Featured Products"
                  mode="snap"
                  direction="left"
                  autoPlayMs={3600}
                  itemClassName="w-[78cqw] sm:w-[45cqw] lg:w-[29.5cqw] shrink-0"
                >
                  {featuredProducts.map((p) => (
                    <ProductCard key={p.id} product={p} eager />
                  ))}
                </InfiniteCarousel>
              </RevealSection>
            </div>
          </section>
        );

      case "PRODUCT_SPOTLIGHT":
        if (!spotlightProduct) return null;
        return (
          <section
            key={section.id}
            className="bg-[#2C1810] text-[#FAF8F5] py-14 sm:py-20"
          >
            <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6">
                <Product3DShowcase
                  modelUrl={null}
                  posterUrl={buildCloudinaryUrl(
                    spotlightProduct.images.find(
                      (img) => !isVideoMedia(img.secureUrl, img.format)
                    )?.secureUrl ??
                      spotlightProduct.images[0]?.secureUrl ??
                      "/images/hero-bridal-atelier.svg",
                    1200,
                    "4:5"
                  )}
                  altText={spotlightProduct.name}
                  className="aspect-[4/5] max-w-lg mx-auto"
                />
              </div>
              <div className="lg:col-span-6 space-y-6">
                <p className="text-xs uppercase tracking-[0.22em] text-[#E5C89B] font-semibold">
                  {section.title}
                </p>
                <h2 className="font-editorial text-3xl sm:text-5xl font-medium leading-tight text-white">
                  {spotlightProduct.name}
                </h2>
                <p className="text-base text-[#D6D3D1] leading-relaxed max-w-xl">
                  {spotlightProduct.shortDescription}
                </p>
                <p className="text-2xl font-semibold text-[#E5C89B]">
                  {formatINR(spotlightProduct.basePricePaise)}
                </p>
                <div className="flex flex-wrap gap-4 pt-2">
                  <Link
                    href={`/products/${spotlightProduct.slug}`}
                    className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#A67C52] hover:bg-[#8E6640] text-white text-sm font-medium transition-colors"
                  >
                    Inspect Details & Variants <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        );

      case "NEW_ARRIVALS":
        if (newestProducts.length === 0) return null;
        return (
          <section
            key={section.id}
            className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16"
          >
            <RevealSection>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)] font-semibold mb-2">
                    New Arrivals
                  </p>
                  <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1C1917]">
                    {section.title}
                  </h2>
                </div>
                <Link
                  href="/products?sort=newest"
                  className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] font-semibold text-[#2C1810]"
                >
                  Browse Latest <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <InfiniteCarousel
                label="New Arrivals"
                mode="snap"
                direction="right"
                autoPlayMs={4100}
                itemClassName="w-[78cqw] sm:w-[45cqw] lg:w-[29.5cqw] shrink-0"
              >
                {newestProducts.map((p) => (
                  <ProductCard key={p.id} product={p} eager />
                ))}
              </InfiniteCarousel>
            </RevealSection>
          </section>
        );

      case "PROMOTIONAL_BANNER":
        if (!promo.enabled || !promo.title) return null;
        return (
          <section key={section.id} className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
            <div className="bg-[#F3EFE9] border border-[#E7E1D8] p-8 sm:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div className="space-y-3 max-w-2xl">
                {promo.eyebrow ? (
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)] font-semibold">
                    {promo.eyebrow}
                  </p>
                ) : null}
                <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1C1917]">
                  {promo.title}
                </h2>
                {promo.subtitle ? (
                  <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                    {promo.subtitle}
                  </p>
                ) : null}
              </div>
              <Link
                href={promo.ctaHref || "/contact"}
                className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#2C1810] text-white text-sm font-medium shrink-0"
              >
                {promo.ctaLabel || "Book Consultation"}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            {categories.length + collections.length >= 2 ? (
              <div className="bg-[#2C1810] text-[#FAF8F5] border-x border-b border-[#E7E1D8] py-3.5">
                <InfiniteCarousel
                  label="Atelier Highlights Ribbon"
                  mode="marquee"
                  direction="left"
                  speedPxPerSec={26}
                  showArrows={false}
                  gapClassName="gap-8 pr-8"
                  itemClassName="w-auto shrink-0"
                >
                  {[
                    ...collections.map((c) => ({
                      key: `col-${c.id}`,
                      label: c.name,
                      href: `/collections/${c.slug}`,
                    })),
                    ...categories.map((c) => ({
                      key: `cat-${c.id}`,
                      label: c.name,
                      href: `/categories/${c.slug}`,
                    })),
                  ].map((item) => (
                    <Link
                      key={item.key}
                      href={item.href}
                      className="inline-flex items-center gap-8 text-xs uppercase tracking-[0.22em] text-[#E5C89B] hover:text-white transition-colors whitespace-nowrap"
                    >
                      <span>{item.label}</span>
                      <span className="h-1.5 w-1.5 rotate-45 bg-[#A67C52]" aria-hidden="true" />
                    </Link>
                  ))}
                </InfiniteCarousel>
              </div>
            ) : null}
          </section>
        );

      case "EDITORIAL_STORY":
        return (
          <section
            key={section.id}
            className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-16 sm:py-20 border-t border-[#E7E1D8]"
          >
            <RevealSection className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5 space-y-4">
                <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)] font-semibold">
                  Heritage & Craft
                </p>
                <h2 className="font-editorial text-3xl sm:text-4xl font-medium text-[#1C1917]">
                  {section.title}
                </h2>
              </div>
              <div className="lg:col-span-7 space-y-4 text-sm sm:text-base text-[#57534E] leading-relaxed">
                <p>{settings.aboutContent}</p>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] font-semibold text-[#2C1810] pt-2"
                >
                  Read Atelier Story <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </RevealSection>
          </section>
        );

      case "WHATSAPP_CTA":
        return (
          <section key={section.id} className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 pt-6">
            <div className="bg-white border border-[#E7E1D8] p-8 sm:p-12 text-center space-y-5">
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--brand-accent)] font-semibold">
                Personal Styling
              </p>
              <h2 className="font-editorial text-3xl sm:text-4xl text-[#1C1917]">
                {section.title}
              </h2>
              <p className="text-sm sm:text-base text-[#57534E] max-w-xl mx-auto">
                {section.subtitle}
              </p>
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#2C1810] text-white text-sm font-medium hover:bg-[#1C1917] transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#E5C89B]" />
                  Connect with Stylist on WhatsApp
                </a>
              ) : null}
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return <>{orderedSections.map(renderSection)}</>;
}
