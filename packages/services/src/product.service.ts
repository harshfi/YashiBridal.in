import { prisma, Prisma } from "@repo/database";
import { STOREFRONT_CACHE_TAGS } from "@repo/config";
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

export async function listPublicProducts(rawQuery: Record<string, unknown>) {
  const query = productFilterQuerySchema.parse(rawQuery);

  const where: Prisma.ProductWhereInput = {
    isActive: true,
    isArchived: false,
    category: { isActive: true, isArchived: false },
  };

  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { shortDescription: { contains: query.search, mode: "insensitive" } },
      { fullDescription: { contains: query.search, mode: "insensitive" } },
    ];
  }

  if (query.category) {
    where.category = { slug: query.category, isActive: true, isArchived: false };
  }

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

  if (query.color) {
    where.attributes = {
      path: ["Color"],
      string_contains: query.color,
    };
  }

  if (query.fabric) {
    where.attributes = {
      path: ["Fabric"],
      string_contains: query.fabric,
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

  const related = await prisma.product.findMany({
    where: {
      id: { not: product.id },
      categoryId: product.categoryId,
      isActive: true,
      isArchived: false,
    },
    take: 4,
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    include: publicProductInclude,
  });

  return { product, related };
}

export async function listPublicFilterFacets() {
  const products = await prisma.product.findMany({
    where: { isActive: true, isArchived: false },
    select: { attributes: true, basePricePaise: true },
  });

  const colors = new Set<string>();
  const fabrics = new Set<string>();
  let minPricePaise = 0;
  let maxPricePaise = 0;

  for (const p of products) {
    const attrs = (p.attributes ?? {}) as Record<string, unknown>;
    if (typeof attrs.Color === "string" && attrs.Color) colors.add(attrs.Color);
    if (typeof attrs.Fabric === "string" && attrs.Fabric) fabrics.add(attrs.Fabric);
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
