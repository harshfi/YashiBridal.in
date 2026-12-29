import type { Client } from "@elastic/elasticsearch";
import { prisma, Prisma } from "@repo/database";
import {
  deleteProductDocument,
  getElasticsearchAliasName,
  indexProductDocument,
  isElasticsearchConfigured,
  pingElasticsearch,
  rebuildElasticsearchIndexWithAlias,
} from "@repo/integrations/elasticsearch";
import type { AdminSearchOverview, ProductSearchDocument } from "@repo/types";
import { isVideoMedia, resolveColorDefinition, slugify } from "@repo/utils";
import { upsertSearchColorSchema, upsertSearchSynonymSchema } from "@repo/validators";
import { recordAuditLog } from "./audit.service";

export const SEARCH_PRODUCT_INCLUDE = {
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

export type SearchableProductRecord = Prisma.ProductGetPayload<{
  include: typeof SEARCH_PRODUCT_INCLUDE;
}>;

export function productToSearchDocument(
  p: SearchableProductRecord
): ProductSearchDocument {
  const attrs = (p.attributes ?? {}) as Record<string, string>;
  const resolvedColor = resolveColorDefinition(p.primaryShade || attrs.Color);
  const primaryShade = p.primaryShade || attrs.Color || resolvedColor.shadeName;
  const primaryColorFamily = p.primaryColorFamily || resolvedColor.colorFamily;
  const primaryColorHex = p.primaryColorHex || resolvedColor.hexPrimary;
  const secondaryColorHex =
    p.secondaryColorHex ?? resolvedColor.hexSecondary ?? null;

  const variantColors = Array.from(
    new Set(
      p.variants
        .map((v) => {
          const va = (v.attributes ?? {}) as Record<string, string>;
          return va.Color || "";
        })
        .filter(Boolean)
    )
  );
  const variantSizes = Array.from(
    new Set(
      p.variants
        .map((v) => {
          const va = (v.attributes ?? {}) as Record<string, string>;
          return va.Size || "";
        })
        .filter(Boolean)
    )
  );
  const skuList = Array.from(
    new Set(p.variants.map((v) => v.sku).filter((s): s is string => Boolean(s)))
  );

  const shades = Array.from(
    new Set([
      primaryShade,
      ...(p.secondaryShade ? [p.secondaryShade] : []),
      ...variantColors,
    ].filter(Boolean))
  );
  const colorFamilies = Array.from(
    new Set(
      [
        primaryColorFamily,
        ...variantColors.map((c) => resolveColorDefinition(c).colorFamily),
      ].filter(Boolean)
    )
  );

  const fabrics =
    p.fabrics.length > 0
      ? p.fabrics
      : attrs.Fabric
        ? attrs.Fabric.split(/[,/&]/).map((s) => s.trim()).filter(Boolean)
        : [];
  const embroideryTechniques =
    p.embroideryTechniques.length > 0
      ? p.embroideryTechniques
      : attrs.Craft
        ? attrs.Craft.split(/[,/&]/).map((s) => s.trim()).filter(Boolean)
        : [];

  const stillImage =
    p.images.find((m) => !isVideoMedia(m.secureUrl, m.format)) ?? p.images[0];
  const hasDiscount = Boolean(
    p.originalPricePaise && p.originalPricePaise > p.basePricePaise
  );
  const discountPercent =
    hasDiscount && p.originalPricePaise
      ? Math.round(
          ((p.originalPricePaise - p.basePricePaise) / p.originalPricePaise) * 100
        )
      : 0;

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    nameSuggest: p.name,
    skuList,
    shortDescription: p.shortDescription,
    fullDescription: p.fullDescription,
    basePricePaise: p.basePricePaise,
    originalPricePaise: p.originalPricePaise,
    hasDiscount,
    discountPercent,
    categoryId: p.categoryId,
    categorySlug: p.category.slug,
    categoryName: p.category.name,
    collectionIds: p.collections.map((c) => c.collection.id),
    collectionSlugs: p.collections.map((c) => c.collection.slug),
    collectionNames: p.collections.map((c) => c.collection.name),
    primaryColorFamily,
    primaryShade,
    primaryColorHex,
    secondaryShade: p.secondaryShade ?? null,
    secondaryColorHex,
    metallicAccent: p.metallicAccent ?? null,
    isDualTone: p.isDualTone || resolvedColor.isDualTone,
    isMulticolour: p.isMulticolour || resolvedColor.isMulticolour,
    paletteTone: p.paletteTone || resolvedColor.paletteTone,
    shades,
    colorFamilies,
    fabrics,
    embroideryTechniques,
    occasions: p.occasions,
    styles: p.styles,
    motifs: p.motifs,
    embellishmentLevel: p.embellishmentLevel ?? null,
    silhouette: p.silhouette ?? null,
    neckline: p.neckline ?? null,
    sleeveStyle: p.sleeveStyle ?? null,
    borderStyle: p.borderStyle ?? null,
    customizationAvailable: p.customizationAvailable,
    variantColors,
    variantSizes,
    isActive: p.isActive,
    isArchived: p.isArchived,
    isFeatured: p.isFeatured,
    isNewArrival: p.isNewArrival,
    has3dModel: Boolean(p.model3d),
    searchPopularityScore: p.searchPopularityScore,
    primaryImageUrl: stillImage?.secureUrl ?? "/images/hero-bridal-atelier.svg",
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export async function getActiveSynonymRulesForRuntime() {
  try {
    return await prisma.searchSynonymRule.findMany({
      where: { isActive: true },
      orderBy: [{ ruleType: "asc" }, { groupKey: "asc" }],
    });
  } catch {
    return [];
  }
}

export async function syncProductToSearchIndex(
  productId: string,
  operation: "UPSERT" | "DELETE" = "UPSERT",
  overrideClient?: Client | null
): Promise<{ status: "COMPLETED" | "PENDING" | "FAILED"; error?: string }> {
  const aliasName = getElasticsearchAliasName();
  let jobId: string | null = null;
  try {
    const job = await prisma.searchSyncJob.create({
      data: {
        entityType: "PRODUCT",
        entityId: productId,
        operation,
        status: "PENDING",
        targetIndex: aliasName,
      },
    });
    jobId = job.id;
  } catch {
    // Non-fatal if searchSyncJob table is mocked or absent in unit tests
  }

  const configured = overrideClient !== undefined ? Boolean(overrideClient) : isElasticsearchConfigured();
  if (!configured) {
    if (jobId) {
      await prisma.searchSyncJob
        .update({
          where: { id: jobId },
          data: {
            status: "COMPLETED",
            completedAt: new Date(),
            lastError: null,
          },
        })
        .catch(() => undefined);
    }
    return { status: "COMPLETED" };
  }

  try {
    if (operation === "DELETE") {
      await deleteProductDocument(productId, overrideClient);
    } else {
      const product = await prisma.product.findUnique({
        where: { id: productId },
        include: SEARCH_PRODUCT_INCLUDE,
      });
      if (!product || !product.isActive || product.isArchived) {
        await deleteProductDocument(productId, overrideClient);
      } else {
        await indexProductDocument(productToSearchDocument(product), overrideClient);
      }
    }

    if (jobId) {
      await prisma.searchSyncJob
        .update({
          where: { id: jobId },
          data: {
            status: "COMPLETED",
            attemptCount: { increment: 1 },
            completedAt: new Date(),
            lastError: null,
          },
        })
        .catch(() => undefined);
    }
    await prisma.searchIndexState
      .upsert({
        where: { id: "default" },
        update: {
          aliasName,
          lastSyncAt: new Date(),
          lastStatus: "READY",
          lastError: null,
        },
        create: {
          id: "default",
          aliasName,
          lastSyncAt: new Date(),
          lastStatus: "READY",
          lastEngineUsed: "elasticsearch",
        },
      })
      .catch(() => undefined);

    return { status: "COMPLETED" };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Elasticsearch sync failed";
    if (jobId) {
      await prisma.searchSyncJob
        .update({
          where: { id: jobId },
          data: {
            status: "FAILED",
            attemptCount: { increment: 1 },
            nextRetryAt: new Date(Date.now() + 60_000),
            lastError: message.slice(0, 500),
          },
        })
        .catch(() => undefined);
    }
    return { status: "FAILED", error: message };
  }
}

export async function syncCategoryOrCollectionProducts(
  entityType: "CATEGORY" | "COLLECTION",
  entityId: string,
  overrideClient?: Client | null
) {
  try {
    const products = await prisma.product.findMany({
      where:
        entityType === "CATEGORY"
          ? { categoryId: entityId, isArchived: false }
          : { collections: { some: { collectionId: entityId } }, isArchived: false },
      select: { id: true, isActive: true },
      take: 250,
    });
    for (const prod of products) {
      await syncProductToSearchIndex(
        prod.id,
        prod.isActive ? "UPSERT" : "DELETE",
        overrideClient
      );
    }
  } catch {
    // Non-blocking safeguard so category/collection mutations never fail if ES is offline
  }
}

export async function retryFailedSearchSyncJobs(overrideClient?: Client | null) {
  const jobs = await prisma.searchSyncJob.findMany({
    where: {
      status: { in: ["FAILED", "PENDING"] },
      nextRetryAt: { lte: new Date() },
      attemptCount: { lt: 5 },
    },
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  let succeeded = 0;
  let failed = 0;

  for (const job of jobs) {
    if (job.entityType === "PRODUCT") {
      const product = await prisma.product.findUnique({
        where: { id: job.entityId },
        include: SEARCH_PRODUCT_INCLUDE,
      });
      const configured =
        overrideClient !== undefined ? Boolean(overrideClient) : isElasticsearchConfigured();

      if (!configured) {
        await prisma.searchSyncJob.update({
          where: { id: job.id },
          data: { status: "COMPLETED", completedAt: new Date() },
        });
        succeeded++;
        continue;
      }

      try {
        if (job.operation === "DELETE" || !product || !product.isActive || product.isArchived) {
          await deleteProductDocument(job.entityId, overrideClient);
        } else {
          await indexProductDocument(productToSearchDocument(product), overrideClient);
        }
        await prisma.searchSyncJob.update({
          where: { id: job.id },
          data: {
            status: "COMPLETED",
            attemptCount: { increment: 1 },
            completedAt: new Date(),
            lastError: null,
          },
        });
        succeeded++;
      } catch (err) {
        const nextAttempt = job.attemptCount + 1;
        const delayMs = Math.min(30 * 60_000, 30_000 * Math.pow(2, nextAttempt));
        await prisma.searchSyncJob.update({
          where: { id: job.id },
          data: {
            status: "FAILED",
            attemptCount: nextAttempt,
            nextRetryAt: new Date(Date.now() + delayMs),
            lastError: err instanceof Error ? err.message.slice(0, 500) : "Retry failed",
          },
        });
        failed++;
      }
    }
  }

  return { scanned: jobs.length, succeeded, failed };
}

export async function rebuildAllSearchIndices(
  actor?: { id: string; email: string },
  overrideClient?: Client | null
) {
  const [products, synonyms] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true, isArchived: false, category: { isActive: true, isArchived: false } },
      include: SEARCH_PRODUCT_INCLUDE,
    }),
    getActiveSynonymRulesForRuntime(),
  ]);

  const docs = products.map(productToSearchDocument);
  const equivalentLines = synonyms
    .filter((s) => s.ruleType === "EQUIVALENT" && s.terms.length >= 2)
    .map((s) => s.terms.map((t) => t.toLowerCase()).join(", "));

  const configured =
    overrideClient !== undefined ? Boolean(overrideClient) : isElasticsearchConfigured();
  const aliasName = getElasticsearchAliasName();

  if (!configured) {
    const state = await prisma.searchIndexState.upsert({
      where: { id: "default" },
      update: {
        aliasName,
        activeIndexName: null,
        indexedDocCount: docs.length,
        lastSyncAt: new Date(),
        lastFullReindexAt: new Date(),
        lastEngineUsed: "postgres_fallback",
        lastStatus: "FALLBACK_ONLY",
        lastError: "ELASTICSEARCH_URL / ELASTICSEARCH_CLOUD_ID not configured; PostgreSQL pg_trgm/FTS active.",
      },
      create: {
        id: "default",
        aliasName,
        activeIndexName: null,
        indexedDocCount: docs.length,
        lastSyncAt: new Date(),
        lastFullReindexAt: new Date(),
        lastEngineUsed: "postgres_fallback",
        lastStatus: "FALLBACK_ONLY",
      },
    });
    if (actor) {
      await recordAuditLog({
        actorUserId: actor.id,
        actorEmail: actor.email,
        action: "SEARCH_REINDEX_PG_SYNC",
        resourceType: "SearchIndexState",
        resourceId: state.id,
        metadata: { docCount: docs.length, mode: "postgres_fallback" },
      });
    }
    return {
      engine: "postgres_fallback" as const,
      versionedIndex: null,
      indexedCount: docs.length,
      durationMs: 0,
    };
  }

  const res = await rebuildElasticsearchIndexWithAlias(
    docs,
    equivalentLines,
    overrideClient
  );

  await prisma.searchIndexState.upsert({
    where: { id: "default" },
    update: {
      aliasName,
      activeIndexName: res.versionedIndex,
      indexedDocCount: res.indexedCount,
      lastSyncAt: new Date(),
      lastFullReindexAt: new Date(),
      lastEngineUsed: "elasticsearch",
      lastStatus: "READY",
      lastError: null,
    },
    create: {
      id: "default",
      aliasName,
      activeIndexName: res.versionedIndex,
      indexedDocCount: res.indexedCount,
      lastSyncAt: new Date(),
      lastFullReindexAt: new Date(),
      lastEngineUsed: "elasticsearch",
      lastStatus: "READY",
    },
  });

  await prisma.searchSyncJob.updateMany({
    where: { status: { in: ["PENDING", "FAILED"] } },
    data: { status: "COMPLETED", completedAt: new Date() },
  });

  if (actor) {
    await recordAuditLog({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: "SEARCH_REINDEX_ELASTICSEARCH",
      resourceType: "SearchIndexState",
      resourceId: "default",
      metadata: res,
    });
  }

  return {
    engine: "elasticsearch" as const,
    ...res,
  };
}

export async function listSearchColorDefinitions() {
  return prisma.searchColorDefinition.findMany({
    orderBy: [{ displayOrder: "asc" }, { shadeName: "asc" }],
  });
}

export async function upsertSearchColorDefinition(
  rawInput: unknown,
  actor: { id: string; email: string }
) {
  const data = upsertSearchColorSchema.parse(rawInput);
  const slug = data.slug || slugify(data.shadeName);

  const saved = data.id
    ? await prisma.searchColorDefinition.update({
        where: { id: data.id },
        data: {
          shadeName: data.shadeName,
          slug,
          colorFamily: data.colorFamily,
          hexPrimary: data.hexPrimary,
          hexSecondary: data.hexSecondary ?? null,
          isDualTone: data.isDualTone,
          isMetallic: data.isMetallic,
          isMulticolour: data.isMulticolour,
          paletteTone: data.paletteTone,
          aliases: data.aliases,
          displayOrder: data.displayOrder,
          isActive: data.isActive,
        },
      })
    : await prisma.searchColorDefinition.upsert({
        where: { slug },
        update: {
          shadeName: data.shadeName,
          colorFamily: data.colorFamily,
          hexPrimary: data.hexPrimary,
          hexSecondary: data.hexSecondary ?? null,
          isDualTone: data.isDualTone,
          isMetallic: data.isMetallic,
          isMulticolour: data.isMulticolour,
          paletteTone: data.paletteTone,
          aliases: data.aliases,
          displayOrder: data.displayOrder,
          isActive: data.isActive,
        },
        create: {
          shadeName: data.shadeName,
          slug,
          colorFamily: data.colorFamily,
          hexPrimary: data.hexPrimary,
          hexSecondary: data.hexSecondary ?? null,
          isDualTone: data.isDualTone,
          isMetallic: data.isMetallic,
          isMulticolour: data.isMulticolour,
          paletteTone: data.paletteTone,
          aliases: data.aliases,
          displayOrder: data.displayOrder,
          isActive: data.isActive,
        },
      });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "SEARCH_COLOR_UPSERTED",
    resourceType: "SearchColorDefinition",
    resourceId: saved.id,
    metadata: { shadeName: saved.shadeName, colorFamily: saved.colorFamily },
  });

  return saved;
}

export async function deleteSearchColorDefinition(
  id: string,
  actor: { id: string; email: string }
) {
  const deleted = await prisma.searchColorDefinition.delete({ where: { id } });
  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "SEARCH_COLOR_DELETED",
    resourceType: "SearchColorDefinition",
    resourceId: id,
    metadata: { shadeName: deleted.shadeName },
  });
  return deleted;
}

export async function listSearchSynonymRules() {
  return prisma.searchSynonymRule.findMany({
    orderBy: [{ ruleType: "asc" }, { groupKey: "asc" }],
  });
}

export async function upsertSearchSynonymRule(
  rawInput: unknown,
  actor: { id: string; email: string }
) {
  const data = upsertSearchSynonymSchema.parse(rawInput);

  const saved = data.id
    ? await prisma.searchSynonymRule.update({
        where: { id: data.id },
        data: {
          groupKey: data.groupKey,
          label: data.label,
          terms: data.terms.map((t) => t.toLowerCase()),
          ruleType: data.ruleType,
          boostWeight: data.boostWeight,
          isActive: data.isActive,
          notes: data.notes,
        },
      })
    : await prisma.searchSynonymRule.upsert({
        where: { groupKey: data.groupKey },
        update: {
          label: data.label,
          terms: data.terms.map((t) => t.toLowerCase()),
          ruleType: data.ruleType,
          boostWeight: data.boostWeight,
          isActive: data.isActive,
          notes: data.notes,
        },
        create: {
          groupKey: data.groupKey,
          label: data.label,
          terms: data.terms.map((t) => t.toLowerCase()),
          ruleType: data.ruleType,
          boostWeight: data.boostWeight,
          isActive: data.isActive,
          notes: data.notes,
        },
      });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "SEARCH_SYNONYM_UPSERTED",
    resourceType: "SearchSynonymRule",
    resourceId: saved.id,
    metadata: { groupKey: saved.groupKey, terms: saved.terms },
  });

  return saved;
}

export async function deleteSearchSynonymRule(
  id: string,
  actor: { id: string; email: string }
) {
  const deleted = await prisma.searchSynonymRule.delete({ where: { id } });
  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "SEARCH_SYNONYM_DELETED",
    resourceType: "SearchSynonymRule",
    resourceId: id,
    metadata: { groupKey: deleted.groupKey },
  });
  return deleted;
}

export async function getAdminSearchOverview(
  overrideClient?: Client | null
): Promise<AdminSearchOverview> {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const configured =
    overrideClient !== undefined ? Boolean(overrideClient) : isElasticsearchConfigured();

  const [
    ping,
    state,
    dbActiveCount,
    pendingJobs,
    failedJobs,
    recentJobs,
    searchEvents,
    whatsappClicks,
  ] = await Promise.all([
    configured
      ? pingElasticsearch(overrideClient)
      : Promise.resolve({ reachable: false, latencyMs: null }),
    prisma.searchIndexState.findUnique({ where: { id: "default" } }),
    prisma.product.count({ where: { isActive: true, isArchived: false } }),
    prisma.searchSyncJob.count({ where: { status: "PENDING" } }),
    prisma.searchSyncJob.count({ where: { status: "FAILED" } }),
    prisma.searchSyncJob.findMany({ orderBy: { createdAt: "desc" }, take: 15 }),
    prisma.analyticsEvent.findMany({
      where: {
        eventType: "SEARCH",
        searchQuery: { not: null },
        createdAt: { gte: since },
      },
      select: {
        searchQuery: true,
        searchResultCount: true,
        productId: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 3000,
    }),
    prisma.analyticsEvent.count({
      where: {
        eventType: "WHATSAPP_ORDER_CLICK",
        createdAt: { gte: since },
        OR: [{ path: { contains: "search" } }, { searchQuery: { not: null } }],
      },
    }),
  ]);

  const termAgg = new Map<
    string,
    { count: number; resultSum: number; resultSamples: number; zeroCount: number; lastAt: Date }
  >();
  let totalProductClicks = 0;
  let zeroResultEvents = 0;

  for (const ev of searchEvents) {
    const q = (ev.searchQuery ?? "").trim().toLowerCase();
    if (!q) continue;
    if (ev.productId) totalProductClicks++;
    if (ev.searchResultCount === 0) zeroResultEvents++;

    const prev = termAgg.get(q) ?? {
      count: 0,
      resultSum: 0,
      resultSamples: 0,
      zeroCount: 0,
      lastAt: ev.createdAt,
    };
    prev.count += 1;
    if (typeof ev.searchResultCount === "number") {
      prev.resultSum += ev.searchResultCount;
      prev.resultSamples += 1;
      if (ev.searchResultCount === 0) prev.zeroCount += 1;
    }
    if (ev.createdAt > prev.lastAt) prev.lastAt = ev.createdAt;
    termAgg.set(q, prev);
  }

  const totalSearches = searchEvents.length;
  const topSearches = Array.from(termAgg.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, 12)
    .map(([query, stat]) => ({
      query,
      count: stat.count,
      avgResults:
        stat.resultSamples > 0 ? Math.round(stat.resultSum / stat.resultSamples) : 0,
    }));

  const zeroResultSearches = Array.from(termAgg.entries())
    .filter(([, stat]) => stat.zeroCount > 0 && stat.resultSum === 0)
    .sort((a, b) => b[1].zeroCount - a[1].zeroCount)
    .slice(0, 12)
    .map(([query, stat]) => ({
      query,
      count: stat.zeroCount,
      lastSearchedAt: stat.lastAt.toISOString(),
    }));

  return {
    engineState: {
      configured,
      reachable: ping.reachable,
      activeEngine: configured && ping.reachable ? "elasticsearch" : "postgres_fallback",
      aliasName: state?.aliasName ?? getElasticsearchAliasName(),
      activeIndexName: state?.activeIndexName ?? null,
      indexedDocCount: state?.indexedDocCount ?? 0,
      dbActiveProductCount: dbActiveCount,
      lastSyncAt: state?.lastSyncAt?.toISOString() ?? null,
      lastFullReindexAt: state?.lastFullReindexAt?.toISOString() ?? null,
      lastStatus:
        configured && !ping.reachable
          ? "DEGRADED"
          : state?.lastStatus ?? (configured ? "READY" : "FALLBACK_ONLY"),
      lastError: state?.lastError ?? ("error" in ping ? ping.error ?? null : null),
      lastQueryLatencyMs: ping.latencyMs ?? state?.lastQueryLatencyMs ?? null,
      pendingJobs,
      failedJobs,
    },
    analytics: {
      totalSearches,
      zeroResultCount: zeroResultEvents,
      searchToProductClickRate:
        totalSearches > 0 ? Number(((totalProductClicks / totalSearches) * 100).toFixed(1)) : 0,
      searchToWhatsAppRate:
        totalSearches > 0 ? Number(((whatsappClicks / totalSearches) * 100).toFixed(1)) : 0,
      topSearches,
      zeroResultSearches,
    },
    recentJobs: recentJobs.map((j) => ({
      id: j.id,
      entityType: j.entityType,
      entityId: j.entityId,
      operation: j.operation,
      status: j.status,
      attemptCount: j.attemptCount,
      lastError: j.lastError,
      createdAt: j.createdAt.toISOString(),
      completedAt: j.completedAt?.toISOString() ?? null,
    })),
  };
}
