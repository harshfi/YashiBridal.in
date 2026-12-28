import { prisma, Prisma } from "@repo/database";
import { STOREFRONT_CACHE_TAGS } from "@repo/config";
import { isVideoMedia } from "@repo/utils";
import { triggerStorefrontRevalidation } from "@repo/integrations/revalidation";
import {
  createProductSchema,
  updateProductSchema,
  productFilterQuerySchema,
} from "@repo/validators";
import { recordAuditLog } from "./audit.service";

const publicProductInclude = {
  category: { select: { id: true, name: true, slug: true } },
  images: { orderBy: { displayOrder: "asc" as const } },
  variants: {
    where: { isActive: true },
    orderBy: { displayOrder: "asc" as const },
  },
  model3d: true,
  collections: {
    include: { collection: { select: { id: true, name: true, slug: true } } },
  },
} satisfies Prisma.ProductInclude;

type PublicProductItem = Prisma.ProductGetPayload<{
  include: typeof publicProductInclude;
}>;

function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i]![0] = i;
  for (let j = 0; j <= n; j++) dp[0]![j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i]![j] = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i]![j] = Math.min(dp[i]![j]!, dp[i - 2]![j - 2]! + cost);
      }
    }
  }
  return dp[m]![n]!;
}

function scoreFieldMatch(fieldRaw: string, rawQuery: string, tokens: string[], weight: number): number {
  const field = normalizeSearchText(fieldRaw);
  if (!field) return 0;

  let score = 0;
  if (field === rawQuery) score += weight * 3.0;
  else if (field.startsWith(rawQuery)) score += weight * 2.2;
  else if (field.includes(rawQuery)) score += weight * 1.6;

  const words = field.split(" ");
  let matchedTokens = 0;
  for (const token of tokens) {
    let bestTokenScore = 0;
    for (const w of words) {
      if (w === token) {
        bestTokenScore = Math.max(bestTokenScore, weight * 1.5);
      } else if (w.startsWith(token)) {
        bestTokenScore = Math.max(bestTokenScore, weight * 1.15);
      } else if (token.length >= 3 && w.includes(token)) {
        bestTokenScore = Math.max(bestTokenScore, weight * 0.9);
      } else if (token.length >= 4 && Math.abs(w.length - token.length) <= 2) {
        const dist = damerauLevenshtein(token, w);
        const maxDist = token.length >= 7 ? 2 : 1;
        if (dist <= maxDist) {
          bestTokenScore = Math.max(bestTokenScore, weight * (dist === 1 ? 0.78 : 0.55));
        }
      }
    }
    if (bestTokenScore > 0) {
      matchedTokens++;
      score += bestTokenScore;
    }
  }

  if (tokens.length > 1 && matchedTokens === tokens.length) {
    score += weight * 1.4;
  }

  return score;
}

function scoreProductRelevance(product: PublicProductItem, rawSearch: string): number {
  const normalizedQuery = normalizeSearchText(rawSearch);
  if (!normalizedQuery) return 1;
  const tokens = normalizedQuery.split(" ").filter(Boolean);
  if (tokens.length === 0) return 1;

  const attrs = Object.values((product.attributes ?? {}) as Record<string, string>).join(" ");
  const specs = Object.values((product.specifications ?? {}) as Record<string, string>).join(" ");
  const colNames = product.collections.map((c) => c.collection.name).join(" ");
  const variantText = product.variants
    .map((v) => `${v.name} ${v.sku ?? ""} ${Object.values((v.attributes ?? {}) as Record<string, string>).join(" ")}`)
    .join(" ");

  const totalScore =
    scoreFieldMatch(product.name, normalizedQuery, tokens, 12) +
    scoreFieldMatch(product.category.name, normalizedQuery, tokens, 7) +
    scoreFieldMatch(attrs, normalizedQuery, tokens, 7) +
    scoreFieldMatch(colNames, normalizedQuery, tokens, 6) +
    scoreFieldMatch(variantText, normalizedQuery, tokens, 5) +
    scoreFieldMatch(product.shortDescription, normalizedQuery, tokens, 4) +
    scoreFieldMatch(specs, normalizedQuery, tokens, 3) +
    scoreFieldMatch(product.fullDescription, normalizedQuery, tokens, 2);

  return totalScore;
}

export async function listPublicProducts(rawQuery: Record<string, unknown>) {
  const query = productFilterQuerySchema.parse(rawQuery);
  const searchTerm = (query.search || query.q || "").trim();

  const andClauses: Prisma.ProductWhereInput[] = [];
  if (query.color) {
    andClauses.push({ attributes: { path: ["Color"], string_contains: query.color } });
  }
  if (query.fabric) {
    andClauses.push({ attributes: { path: ["Fabric"], string_contains: query.fabric } });
  }
  if (query.craft) {
    andClauses.push({ attributes: { path: ["Craft"], string_contains: query.craft } });
  }

  const where: Prisma.ProductWhereInput = {
    isActive: true,
    isArchived: false,
    category: query.category
      ? { slug: query.category, isActive: true, isArchived: false }
      : { isActive: true, isArchived: false },
    ...(andClauses.length > 0 ? { AND: andClauses } : {}),
  };

  if (query.collection) {
    where.collections = {
      some: {
        collection: { slug: query.collection, isActive: true, isArchived: false },
      },
    };
  }

  if (query.featured !== undefined) {
    where.isFeatured = query.featured;
  }

  if (query.minPricePaise !== undefined || query.maxPricePaise !== undefined) {
    where.basePricePaise = {
      ...(query.minPricePaise !== undefined ? { gte: query.minPricePaise } : {}),
      ...(query.maxPricePaise !== undefined ? { lte: query.maxPricePaise } : {}),
    };
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    query.sort === "price_asc"
      ? [{ basePricePaise: "asc" }, { createdAt: "desc" }]
      : query.sort === "price_desc"
        ? [{ basePricePaise: "desc" }, { createdAt: "desc" }]
        : query.sort === "name_asc"
          ? [{ name: "asc" }]
          : query.sort === "newest"
            ? [{ createdAt: "desc" }]
            : [{ isFeatured: "desc" }, { createdAt: "desc" }];

  // When search text is provided, perform weighted + typo-tolerant multi-field fuzzy matching
  if (searchTerm) {
    const candidates = await prisma.product.findMany({
      where,
      orderBy,
      include: publicProductInclude,
    });

    const scored = candidates
      .map((item) => ({ item, score: scoreProductRelevance(item, searchTerm) }))
      .filter((entry) => entry.score > 0);

    if (query.sort === "relevance" || query.sort === "featured") {
      scored.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.item.isFeatured !== b.item.isFeatured) return a.item.isFeatured ? -1 : 1;
        return b.item.createdAt.getTime() - a.item.createdAt.getTime();
      });
    }

    const total = scored.length;
    const start = (query.page - 1) * query.pageSize;
    const items = scored.slice(start, start + query.pageSize).map((s) => s.item);

    return {
      items,
      total,
      page: query.page,
      pageSize: query.pageSize,
      totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  }

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      include: publicProductInclude,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

export async function searchCatalogueAutocomplete(rawQuery: string) {
  const q = rawQuery.trim();
  const normalizedQuery = normalizeSearchText(q);
  const tokens = normalizedQuery ? normalizedQuery.split(" ").filter(Boolean) : [];

  const [allCategories, allCollections, allProducts] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true, isArchived: false },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        imageUrl: true,
        _count: { select: { products: { where: { isActive: true, isArchived: false } } } },
      },
    }),
    prisma.collection.findMany({
      where: { isActive: true, isArchived: false },
      orderBy: [{ isFeatured: "desc" }, { displayOrder: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        _count: { select: { products: true } },
      },
    }),
    prisma.product.findMany({
      where: { isActive: true, isArchived: false, category: { isActive: true, isArchived: false } },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      include: publicProductInclude,
    }),
  ]);

  const categories = tokens.length === 0
    ? allCategories.slice(0, 6)
    : allCategories
        .map((c) => ({ c, score: scoreFieldMatch(c.name, normalizedQuery, tokens, 10) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map((x) => x.c);

  const collections = tokens.length === 0
    ? allCollections.slice(0, 4)
    : allCollections
        .map((c) => ({ c, score: scoreFieldMatch(c.name, normalizedQuery, tokens, 10) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map((x) => x.c);

  const productMatches = (tokens.length === 0
    ? allProducts.slice(0, 5)
    : allProducts
        .map((p) => ({ p, score: scoreProductRelevance(p, q) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
        .map((x) => x.p)
  ).map((p) => {
    const stillImg = p.images.find((m) => !isVideoMedia(m.secureUrl, m.format)) ?? p.images[0];
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      categoryName: p.category.name,
      basePricePaise: p.basePricePaise,
      imageUrl: stillImg?.secureUrl ?? "/images/hero-bridal-atelier.svg",
    };
  });

  const tagSet = new Map<string, { label: string; facet: "color" | "fabric" | "craft" }>();
  for (const p of allProducts) {
    const attrs = (p.attributes ?? {}) as Record<string, string>;
    if (attrs.Color) tagSet.set(`color:${attrs.Color}`, { label: attrs.Color, facet: "color" });
    if (attrs.Fabric) tagSet.set(`fabric:${attrs.Fabric}`, { label: attrs.Fabric, facet: "fabric" });
    if (attrs.Craft) tagSet.set(`craft:${attrs.Craft}`, { label: attrs.Craft, facet: "craft" });
  }

  const attributes = Array.from(tagSet.values())
    .filter((tag) =>
      tokens.length === 0
        ? true
        : scoreFieldMatch(tag.label, normalizedQuery, tokens, 8) > 0
    )
    .slice(0, 6);

  return {
    query: q,
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      productCount: c._count.products,
    })),
    collections: collections.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
    })),
    attributes,
    products: productMatches,
  };
}

export async function getPublicProductBySlug(slug: string) {
  const product = await prisma.product.findFirst({
    where: {
      slug,
      isActive: true,
      isArchived: false,
      category: { isActive: true, isArchived: false },
    },
    include: publicProductInclude,
  });

  if (!product) return null;

  const sameCategoryRelated = await prisma.product.findMany({
    where: {
      id: { not: product.id },
      categoryId: product.categoryId,
      isActive: true,
      isArchived: false,
    },
    take: 6,
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    include: publicProductInclude,
  });

  const related = [...sameCategoryRelated];
  if (related.length < 6) {
    const excludeIds = [product.id, ...related.map((p) => p.id)];
    const complementary = await prisma.product.findMany({
      where: {
        id: { notIn: excludeIds },
        isActive: true,
        isArchived: false,
        category: { isActive: true, isArchived: false },
      },
      take: 6 - related.length,
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      include: publicProductInclude,
    });
    related.push(...complementary);
  }

  return { product, related };
}

export async function listPublicFilterFacets() {
  const products = await prisma.product.findMany({
    where: { isActive: true, isArchived: false },
    select: { attributes: true, basePricePaise: true },
  });

  const colors = new Set<string>();
  const fabrics = new Set<string>();
  const crafts = new Set<string>();
  let minPricePaise = 0;
  let maxPricePaise = 0;

  for (const p of products) {
    const attrs = (p.attributes ?? {}) as Record<string, unknown>;
    if (typeof attrs.Color === "string" && attrs.Color) colors.add(attrs.Color);
    if (typeof attrs.Fabric === "string" && attrs.Fabric) fabrics.add(attrs.Fabric);
    if (typeof attrs.Craft === "string" && attrs.Craft) crafts.add(attrs.Craft);
    if (minPricePaise === 0 || p.basePricePaise < minPricePaise) {
      minPricePaise = p.basePricePaise;
    }
    if (p.basePricePaise > maxPricePaise) {
      maxPricePaise = p.basePricePaise;
    }
  }

  return {
    colors: Array.from(colors).sort(),
    fabrics: Array.from(fabrics).sort(),
    crafts: Array.from(crafts).sort(),
    minPricePaise,
    maxPricePaise,
  };
}

export async function listAdminProducts(params: {
  search?: string;
  categoryId?: string;
  status?: "ALL" | "ACTIVE" | "INACTIVE" | "ARCHIVED";
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));

  const where: Prisma.ProductWhereInput = {};
  if (params.search) {
    where.OR = [
      { name: { contains: params.search, mode: "insensitive" } },
      { slug: { contains: params.search, mode: "insensitive" } },
    ];
  }
  if (params.categoryId) where.categoryId = params.categoryId;

  if (params.status === "ACTIVE") {
    where.isActive = true;
    where.isArchived = false;
  } else if (params.status === "INACTIVE") {
    where.isActive = false;
    where.isArchived = false;
  } else if (params.status === "ARCHIVED") {
    where.isArchived = true;
  } else {
    where.isArchived = false;
  }

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        category: { select: { id: true, name: true } },
        images: { orderBy: { displayOrder: "asc" }, take: 1 },
        _count: { select: { variants: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getAdminProductById(id: string) {
  return prisma.product.findUnique({
    where: { id },
    include: publicProductInclude,
  });
}

export async function createProduct(
  rawInput: unknown,
  actor: { id: string; email: string }
) {
  const data = createProductSchema.parse(rawInput);

  const product = await prisma.product.create({
    data: {
      name: data.name,
      slug: data.slug,
      shortDescription: data.shortDescription,
      fullDescription: data.fullDescription,
      basePricePaise: data.basePricePaise,
      originalPricePaise: data.originalPricePaise ?? null,
      categoryId: data.categoryId,
      attributes: data.attributes as Prisma.InputJsonValue,
      specifications: data.specifications as Prisma.InputJsonValue,
      isActive: data.isActive,
      isFeatured: data.isFeatured,
      seoTitle: data.seoTitle ?? null,
      seoDescription: data.seoDescription ?? null,
      collections: {
        create: data.collectionIds.map((cid, idx) => ({
          collectionId: cid,
          displayOrder: idx,
        })),
      },
      variants: {
        create: data.variants.map((v, idx) => ({
          sku: v.sku || null,
          name: v.name,
          attributes: v.attributes as Prisma.InputJsonValue,
          priceOverridePaise: v.priceOverridePaise ?? null,
          isActive: v.isActive,
          displayOrder: v.displayOrder ?? idx,
        })),
      },
      images: {
        create: data.images.map((img, idx) => ({
          cloudinaryPublicId: img.cloudinaryPublicId,
          secureUrl: img.secureUrl,
          width: img.width,
          height: img.height,
          format: img.format,
          fileSizeBytes: img.fileSizeBytes,
          altText: img.altText,
          displayOrder: img.displayOrder ?? idx,
          isPrimary: idx === 0 ? true : img.isPrimary,
        })),
      },
      ...(data.model3d
        ? {
            model3d: {
              create: {
                modelUrl: data.model3d.modelUrl,
                format: data.model3d.format,
                posterImageUrl: data.model3d.posterImageUrl ?? null,
                fileSizeBytes: data.model3d.fileSizeBytes ?? null,
                altDescription: data.model3d.altDescription,
              },
            },
          }
        : {}),
    },
    include: publicProductInclude,
  });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "PRODUCT_CREATED",
    resourceType: "Product",
    resourceId: product.id,
    metadata: { name: product.name, slug: product.slug },
  });

  await triggerStorefrontRevalidation({
    tags: [STOREFRONT_CACHE_TAGS.PRODUCTS, STOREFRONT_CACHE_TAGS.HOMEPAGE],
    paths: ["/", "/products", `/products/${product.slug}`],
    reason: "product_created",
  });

  return product;
}

export async function updateProduct(
  id: string,
  rawInput: unknown,
  actor: { id: string; email: string }
) {
  const data = updateProductSchema.parse(rawInput);

  const product = await prisma.$transaction(async (tx) => {
    if (data.collectionIds !== undefined) {
      await tx.productCollection.deleteMany({ where: { productId: id } });
      if (data.collectionIds.length > 0) {
        await tx.productCollection.createMany({
          data: data.collectionIds.map((cid, idx) => ({
            productId: id,
            collectionId: cid,
            displayOrder: idx,
          })),
        });
      }
    }

    if (data.variants !== undefined) {
      await tx.variant.deleteMany({ where: { productId: id } });
      await tx.variant.createMany({
        data: data.variants.map((v, idx) => ({
          productId: id,
          sku: v.sku || null,
          name: v.name,
          attributes: v.attributes as Prisma.InputJsonValue,
          priceOverridePaise: v.priceOverridePaise ?? null,
          isActive: v.isActive,
          displayOrder: v.displayOrder ?? idx,
        })),
      });
    }

    if (data.images !== undefined) {
      await tx.productImage.updateMany({
        where: { productId: id },
        data: { productId: null },
      });
      for (let idx = 0; idx < data.images.length; idx++) {
        const img = data.images[idx]!;
        await tx.productImage.upsert({
          where: { cloudinaryPublicId: img.cloudinaryPublicId },
          update: {
            productId: id,
            altText: img.altText,
            displayOrder: img.displayOrder ?? idx,
            isPrimary: img.isPrimary ?? idx === 0,
          },
          create: {
            productId: id,
            cloudinaryPublicId: img.cloudinaryPublicId,
            secureUrl: img.secureUrl,
            width: img.width,
            height: img.height,
            format: img.format,
            fileSizeBytes: img.fileSizeBytes,
            altText: img.altText,
            displayOrder: img.displayOrder ?? idx,
            isPrimary: img.isPrimary ?? idx === 0,
          },
        });
      }
    }

    if (data.model3d !== undefined) {
      await tx.productModel.deleteMany({ where: { productId: id } });
      if (data.model3d) {
        await tx.productModel.create({
          data: {
            productId: id,
            modelUrl: data.model3d.modelUrl,
            format: data.model3d.format,
            posterImageUrl: data.model3d.posterImageUrl ?? null,
            fileSizeBytes: data.model3d.fileSizeBytes ?? null,
            altDescription: data.model3d.altDescription,
          },
        });
      }
    }

    return tx.product.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.slug !== undefined ? { slug: data.slug } : {}),
        ...(data.shortDescription !== undefined
          ? { shortDescription: data.shortDescription }
          : {}),
        ...(data.fullDescription !== undefined ? { fullDescription: data.fullDescription } : {}),
        ...(data.basePricePaise !== undefined ? { basePricePaise: data.basePricePaise } : {}),
        ...(data.originalPricePaise !== undefined
          ? { originalPricePaise: data.originalPricePaise }
          : {}),
        ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
        ...(data.attributes !== undefined
          ? { attributes: data.attributes as Prisma.InputJsonValue }
          : {}),
        ...(data.specifications !== undefined
          ? { specifications: data.specifications as Prisma.InputJsonValue }
          : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
        ...(data.seoTitle !== undefined ? { seoTitle: data.seoTitle } : {}),
        ...(data.seoDescription !== undefined ? { seoDescription: data.seoDescription } : {}),
      },
      include: publicProductInclude,
    });
  });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "PRODUCT_UPDATED",
    resourceType: "Product",
    resourceId: product.id,
    metadata: { name: product.name, slug: product.slug, isActive: product.isActive },
  });

  await triggerStorefrontRevalidation({
    tags: [STOREFRONT_CACHE_TAGS.PRODUCTS, STOREFRONT_CACHE_TAGS.HOMEPAGE],
    paths: ["/", "/products", `/products/${product.slug}`],
    reason: "product_updated",
  });

  return product;
}

export async function archiveProduct(
  id: string,
  actor: { id: string; email: string }
) {
  const product = await prisma.product.update({
    where: { id },
    data: { isArchived: true, isActive: false },
  });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "PRODUCT_ARCHIVED",
    resourceType: "Product",
    resourceId: product.id,
    metadata: { name: product.name, slug: product.slug },
  });

  await triggerStorefrontRevalidation({
    tags: [STOREFRONT_CACHE_TAGS.PRODUCTS, STOREFRONT_CACHE_TAGS.HOMEPAGE],
    paths: ["/", "/products", `/products/${product.slug}`],
    reason: "product_archived",
  });

  return product;
}
