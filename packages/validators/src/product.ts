import { z } from "zod";
import { slugify } from "@repo/utils";

export const productVariantInputSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().max(64).optional().nullable(),
  name: z.string().trim().min(1, "Variant name is required").max(120),
  attributes: z.record(z.string(), z.string()).default({}),
  priceOverridePaise: z.number().int().nonnegative().optional().nullable(),
  isActive: z.boolean().default(true),
  displayOrder: z.number().int().min(0).default(0),
});

export const productImageInputSchema = z.object({
  id: z.string().optional(),
  cloudinaryPublicId: z.string().trim().min(1).max(255),
  secureUrl: z.string().url(),
  width: z.number().int().positive().max(10000),
  height: z.number().int().positive().max(10000),
  format: z.string().trim().max(24),
  fileSizeBytes: z.number().int().nonnegative().max(100_000_000),
  altText: z.string().trim().max(240).default(""),
  displayOrder: z.number().int().min(0).default(0),
  isPrimary: z.boolean().default(false),
});

export const productModelInputSchema = z
  .object({
    modelUrl: z.string().trim().min(1).max(500),
    format: z.enum(["GLB", "GLTF"]).default("GLB"),
    posterImageUrl: z.string().url().optional().nullable(),
    fileSizeBytes: z.number().int().nonnegative().optional().nullable(),
    altDescription: z.string().trim().max(240).default(""),
  })
  .optional()
  .nullable();

export const createProductSchema = z.object({
  name: z.string().trim().min(2, "Product name is required").max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(180)
    .transform((s) => slugify(s)),
  shortDescription: z.string().trim().min(5).max(320),
  fullDescription: z.string().trim().min(10).max(8000),
  basePricePaise: z.number().int().positive("Base price must be greater than zero"),
  originalPricePaise: z.number().int().positive().optional().nullable(),
  categoryId: z.string().min(1, "Category is required"),
  collectionIds: z.array(z.string().min(1)).default([]),
  attributes: z.record(z.string(), z.string()).default({}),
  specifications: z.record(z.string(), z.string()).default({}),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
  variants: z.array(productVariantInputSchema).min(1, "At least one variant is required"),
  images: z.array(productImageInputSchema).default([]),
  model3d: productModelInputSchema,
});

export const updateProductSchema = createProductSchema.partial();

export const productFilterQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(120).optional(),
  collection: z.string().trim().max(120).optional(),
  minPricePaise: z.coerce.number().int().nonnegative().optional(),
  maxPricePaise: z.coerce.number().int().positive().optional(),
  color: z.string().trim().max(60).optional(),
  fabric: z.string().trim().max(60).optional(),
  craft: z.string().trim().max(60).optional(),
  size: z.string().trim().max(60).optional(),
  featured: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
  sort: z
    .enum(["featured", "relevance", "newest", "price_asc", "price_desc", "name_asc"])
    .default("featured"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .transform((s) => slugify(s)),
  description: z.string().trim().max(1000).optional().default(""),
  imageUrl: z.string().url().optional().nullable(),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
});

export const updateCategorySchema = createCategorySchema.partial();

export const createCollectionSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .transform((s) => slugify(s)),
  description: z.string().trim().max(1000).optional().default(""),
  imageUrl: z.string().url().optional().nullable(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  displayOrder: z.number().int().min(0).default(0),
  seoTitle: z.string().trim().max(160).optional().nullable(),
  seoDescription: z.string().trim().max(320).optional().nullable(),
  productIds: z.array(z.string()).optional(),
});

export const updateCollectionSchema = createCollectionSchema.partial();
