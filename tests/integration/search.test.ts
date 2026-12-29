import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Client } from "@elastic/elasticsearch";

process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ||
  "postgresql://sapnilbiswas@localhost:5432/yashibridal_test?sslmode=disable";
process.env.WHATSAPP_SEND_MODE = "mock";

import { prisma } from "@repo/database";
import {
  createCategory,
  createProduct,
  debugSearchRelevance,
  discoverProducts,
  getAdminSearchOverview,
  retryFailedSearchSyncJobs,
  searchCatalogueAutocompleteEnhanced,
  syncProductToSearchIndex,
  upsertSearchColorDefinition,
  upsertSearchSynonymRule,
} from "@repo/services";

const ACTOR = { id: "search-test-admin", email: "search-admin@yashibridal.example.com" };

describe("PostgreSQL Search Fallback, Sync Recovery & Admin Management Integration", () => {
  let lehengaCatId = "";
  let dupattaCatId = "";
  let maroonProdId = "";
  let emeraldProdId = "";

  beforeAll(async () => {
    await prisma.searchSyncJob.deleteMany();
    await prisma.searchIndexState.deleteMany();
    await prisma.analyticsEvent.deleteMany();
    await prisma.productCollection.deleteMany();
    await prisma.variant.deleteMany();
    await prisma.productImage.deleteMany();
    await prisma.product.deleteMany();
    await prisma.category.deleteMany();

    await prisma.user.upsert({
      where: { id: ACTOR.id },
      update: {},
      create: {
        id: ACTOR.id,
        name: "Search Test Admin",
        email: ACTOR.email,
        role: "SUPER_ADMIN",
        isActive: true,
        emailVerified: true,
      },
    });

    const cat1 = await createCategory(
      { name: "Bridal Lehengas", slug: "bridal-lehengas" },
      ACTOR
    );
    const cat2 = await createCategory(
      { name: "Heritage Dupattas", slug: "heritage-dupattas" },
      ACTOR
    );
    lehengaCatId = cat1.id;
    dupattaCatId = cat2.id;

    const p1 = await createProduct(
      {
        name: "Royal Maroon Velvet Bridal Lehenga",
        slug: "royal-maroon-velvet-bridal-lehenga",
        shortDescription: "Maroon velvet lehenga with heavy antique gold zardozi embroidery",
        fullDescription: "Architectural Mughal bridal lehenga in micro velvet with antique zardozi.",
        basePricePaise: 12500000,
        categoryId: lehengaCatId,
        attributes: { Color: "Maroon", Fabric: "Velvet", Craft: "Zardozi" },
        primaryColorFamily: "Crimson & Maroon",
        primaryShade: "Maroon",
        primaryColorHex: "#6B1D24",
        fabrics: ["Velvet", "Silk"],
        embroideryTechniques: ["Zardozi", "Dabka"],
        occasions: ["Wedding"],
        styles: ["Royal", "Traditional"],
        motifs: ["Architectural", "Floral"],
        embellishmentLevel: "Heavy",
        isFeatured: true,
        variants: [
          {
            name: "Maroon — Bespoke",
            sku: "YB-BL-701-MAR",
            attributes: { Color: "Maroon", Size: "Custom Bespoke" },
          },
        ],
      },
      ACTOR
    );
    maroonProdId = p1.id;

    const p2 = await createProduct(
      {
        name: "Emerald Organza Wedding Dupatta",
        slug: "emerald-organza-wedding-dupatta",
        shortDescription: "Lightweight emerald silk organza bridal veil with gota patti",
        fullDescription: "Emerald silk veil for wedding pheras and sangeet.",
        basePricePaise: 3200000,
        categoryId: dupattaCatId,
        attributes: { Color: "Emerald", Fabric: "Organza", Craft: "Gota Patti" },
        primaryColorFamily: "Emerald & Sage",
        primaryShade: "Emerald",
        primaryColorHex: "#196146",
        fabrics: ["Organza", "Silk"],
        embroideryTechniques: ["Gota Patti", "Zari"],
        occasions: ["Wedding", "Sangeet"],
        styles: ["Minimalist", "Traditional"],
        motifs: ["Floral", "Scalloped"],
        embellishmentLevel: "Medium",
        isNewArrival: true,
        variants: [
          {
            name: "Emerald — 2.5m Veil",
            sku: "YB-HD-702-EMR",
            attributes: { Color: "Emerald", Size: "2.5m Veil" },
          },
        ],
      },
      ACTOR
    );
    emeraldProdId = p2.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("discovers products using natural-language attributes, SKU, price bounds, and dynamic facets in PostgreSQL fallback", async () => {
    // 1. SKU exact match
    const skuRes = await discoverProducts({ q: "YB-BL-701-MAR" });
    expect(skuRes.engine).toBe("postgres_fallback");
    expect(skuRes.items[0]!.id).toBe(maroonProdId);

    // 2. Price constraint + colour + fabric NLP extraction
    const under50k = await discoverProducts({ q: "emerald silk under 50000" });
    expect(under50k.items.map((p) => p.id)).toEqual([emeraldProdId]);

    // 3. Synonym & spelling variation (lehnga / dupata / jari)
    const synRes = await discoverProducts({ q: "royal velvet bridal lehnga" });
    expect(synRes.items[0]!.id).toBe(maroonProdId);

    const dupattaSyn = await discoverProducts({ q: "wedding dupata in jari" });
    expect(dupattaSyn.items[0]!.id).toBe(emeraldProdId);

    // 4. Autocomplete returns swatches, fabrics, crafts & thumbnails
    const auto = await searchCatalogueAutocompleteEnhanced("zardzi");
    expect(auto.products[0]!.slug).toBe("royal-maroon-velvet-bridal-lehenga");
    expect(auto.suggestedShades.length).toBeGreaterThan(0);

    // 5. Debug relevance telemetry returns score breakdown
    const debug = await debugSearchRelevance("royal maroon velvet");
    expect(debug.hits[0]!.matchedFields).toContain("exactPrimaryShade");
  });

  it("records failed ES sync jobs with retry recovery and supports admin synonym + colour definitions", async () => {
    // Simulate ES outage during product sync -> creates FAILED job
    const brokenClient = {
      index: vi.fn().mockRejectedValue(new Error("ES timeout simulated")),
      delete: vi.fn().mockRejectedValue(new Error("ES timeout simulated")),
    } as unknown as Client;

    const failedSync = await syncProductToSearchIndex(maroonProdId, "UPSERT", brokenClient);
    expect(failedSync.status).toBe("FAILED");

    const jobRow = await prisma.searchSyncJob.findFirst({
      where: { entityId: maroonProdId, status: "FAILED" },
      orderBy: { createdAt: "desc" },
    });
    expect(jobRow).not.toBeNull();

    // Force retry due time to past and retry with healthy mock ES client -> COMPLETED
    await prisma.searchSyncJob.update({
      where: { id: jobRow!.id },
      data: { nextRetryAt: new Date(Date.now() - 1000) },
    });

    const healthyClient = {
      index: vi.fn().mockResolvedValue({ result: "updated" }),
    } as unknown as Client;

    const retrySummary = await retryFailedSearchSyncJobs(healthyClient);
    expect(retrySummary.succeeded).toBeGreaterThanOrEqual(1);

    // Admin synonym & colour swatch upsert
    const colorDef = await upsertSearchColorDefinition(
      {
        shadeName: "Sindoor Vermilion",
        colorFamily: "Crimson & Maroon",
        hexPrimary: "#A91D24",
        aliases: ["vermilion bridal red"],
      },
      ACTOR
    );
    expect(colorDef.hexPrimary).toBe("#A91D24");

    const synRule = await upsertSearchSynonymRule(
      {
        groupKey: "custom-poshak",
        label: "Poshak Lehenga",
        terms: ["poshak", "lehenga", "rajputi poshak"],
        ruleType: "EQUIVALENT",
        boostWeight: 1.0,
      },
      ACTOR
    );
    expect(synRule.terms).toContain("poshak");

    const overview = await getAdminSearchOverview();
    expect(overview.engineState.dbActiveProductCount).toBe(2);
  });
});
