import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildCloudinaryShareJpgUrl, formatINR, isVideoMedia } from "@repo/utils";
import { getCachedStoreSettings, getPublicProductBySlug } from "@/lib/storefront";
import { ProductDetailView } from "@/components/products/ProductDetailView";

export const revalidate = 300;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resolvedSearch = searchParams ? await searchParams : {};
  const variantParam =
    typeof resolvedSearch.variant === "string" ? resolvedSearch.variant : undefined;

  const data = await getPublicProductBySlug(slug);
  if (!data) {
    return { title: "Product Not Found" };
  }
  const { product } = data;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const matchedVariant = variantParam
    ? product.variants.find((v) => v.id === variantParam)
    : undefined;
  const variantAttrs = (matchedVariant?.attributes ?? {}) as Record<string, unknown>;
  const variantPhotoUrl =
    typeof variantAttrs.imageUrl === "string" && variantAttrs.imageUrl.trim()
      ? variantAttrs.imageUrl.trim()
      : null;

  const primaryStill =
    product.images.find((m) => !isVideoMedia(m.secureUrl, m.format)) ??
    product.images[0];
  const chosenImage = variantPhotoUrl ?? primaryStill?.secureUrl;
  const ogImageUrl = chosenImage
    ? buildCloudinaryShareJpgUrl(chosenImage, 800)
    : null;
  const canonicalUrl = variantParam
    ? `${appUrl}/products/${product.slug}?variant=${encodeURIComponent(variantParam)}`
    : `${appUrl}/products/${product.slug}`;
  const ogTitle = matchedVariant
    ? `${product.name} (${matchedVariant.name}) — ${formatINR(matchedVariant.priceOverridePaise ?? product.basePricePaise)}`
    : product.seoTitle || product.name;

  return {
    title: product.seoTitle || product.name,
    description: product.seoDescription || product.shortDescription,
    alternates: { canonical: `${appUrl}/products/${product.slug}` },
    openGraph: {
      title: ogTitle,
      description: product.seoDescription || product.shortDescription,
      url: canonicalUrl,
      ...(ogImageUrl
        ? {
            images: [
              {
                url: ogImageUrl,
                width: 800,
                height: 1000,
                type: "image/jpeg",
                alt: product.name,
              },
            ],
          }
        : {}),
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [data, settings] = await Promise.all([
    getPublicProductBySlug(slug),
    getCachedStoreSettings(),
  ]);

  if (!data) {
    notFound();
  }

  const { product, related } = data;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.shortDescription,
    image: product.images
      .filter((img) => !isVideoMedia(img.secureUrl, img.format))
      .map((img) =>
        img.secureUrl.startsWith("http") ? img.secureUrl : `${appUrl}${img.secureUrl}`
      ),
    brand: {
      "@type": "Brand",
      name: settings.brandName,
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: (product.basePricePaise / 100).toFixed(2),
      url: `${appUrl}/products/${product.slug}`,
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: appUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: product.category.name,
        item: `${appUrl}/categories/${product.category.slug}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: product.name,
        item: `${appUrl}/products/${product.slug}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductDetailView
        product={{
          ...product,
          attributes: (product.attributes ?? {}) as Record<string, string>,
          specifications: (product.specifications ?? {}) as Record<string, string>,
          variants: product.variants.map((v) => ({
            ...v,
            attributes: (v.attributes ?? {}) as Record<string, string>,
          })),
        }}
        related={related}
        whatsappNumber={settings.whatsappEnquiryNumber}
        defaultEnquiryTemplate={settings.defaultEnquiryTemplate}
      />
    </>
  );
}
