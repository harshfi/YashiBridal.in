import { prisma } from "@repo/database";
import { STOREFRONT_CACHE_TAGS } from "@repo/config";
import { triggerStorefrontRevalidation } from "@repo/integrations/revalidation";
import { createCategorySchema, updateCategorySchema } from "@repo/validators";
import { recordAuditLog } from "./audit.service";
import { syncCategoryOrCollectionProducts } from "./search-sync.service";

export async function listPublicCategories() {
  return prisma.category.findMany({
    where: { isActive: true, isArchived: false },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { products: { where: { isActive: true, isArchived: false } } } },
    },
  });
}

export async function getPublicCategoryBySlug(slug: string) {
  return prisma.category.findFirst({
    where: { slug, isActive: true, isArchived: false },
  });
}

export async function listAdminCategories(includeArchived = false) {
  return prisma.category.findMany({
    where: includeArchived ? {} : { isArchived: false },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { products: true } },
    },
  });
}

export async function createCategory(
  rawInput: unknown,
  actor: { id: string; email: string }
) {
  const data = createCategorySchema.parse(rawInput);
  const category = await prisma.category.create({ data });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "CATEGORY_CREATED",
    resourceType: "Category",
    resourceId: category.id,
    metadata: { name: category.name, slug: category.slug },
  });

  await triggerStorefrontRevalidation({
    tags: [STOREFRONT_CACHE_TAGS.CATEGORIES, STOREFRONT_CACHE_TAGS.HOMEPAGE],
    paths: ["/", "/products", `/categories/${category.slug}`],
    reason: "category_created",
  });

  return category;
}

export async function updateCategory(
  id: string,
  rawInput: unknown,
  actor: { id: string; email: string }
) {
  const data = updateCategorySchema.parse(rawInput);
  const category = await prisma.category.update({
    where: { id },
    data,
  });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "CATEGORY_UPDATED",
    resourceType: "Category",
    resourceId: category.id,
    metadata: { name: category.name, slug: category.slug },
  });

  await syncCategoryOrCollectionProducts("CATEGORY", category.id);

  await triggerStorefrontRevalidation({
    tags: [STOREFRONT_CACHE_TAGS.CATEGORIES, STOREFRONT_CACHE_TAGS.HOMEPAGE],
    paths: ["/", "/products", `/categories/${category.slug}`],
    reason: "category_updated",
  });

  return category;
}

export async function archiveCategory(
  id: string,
  actor: { id: string; email: string }
) {
  const activeProductCount = await prisma.product.count({
    where: { categoryId: id, isActive: true, isArchived: false },
  });

  if (activeProductCount > 0) {
    throw new Error(
      `Cannot archive category while ${activeProductCount} active product(s) belong to it. Reassign or deactivate them first.`
    );
  }

  const category = await prisma.category.update({
    where: { id },
    data: { isArchived: true, isActive: false },
  });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "CATEGORY_ARCHIVED",
    resourceType: "Category",
    resourceId: category.id,
    metadata: { name: category.name },
  });

  await triggerStorefrontRevalidation({
    tags: [STOREFRONT_CACHE_TAGS.CATEGORIES, STOREFRONT_CACHE_TAGS.HOMEPAGE],
    paths: ["/", "/products"],
    reason: "category_archived",
  });

  return category;
}
