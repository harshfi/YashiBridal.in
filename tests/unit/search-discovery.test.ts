import { describe, expect, it, vi } from "vitest";
import { Client } from "@elastic/elasticsearch";
import {
  parseBridalSearchQuery,
  resolveColorDefinition,
  BRIDAL_COLOR_TAXONOMY,
} from "@repo/utils";
import {
  buildElasticsearchSearchRequest,
  buildProductIndexDefinition,
  rebuildElasticsearchIndexWithAlias,
} from "@repo/integrations/elasticsearch";

describe("Bridal NLP Query Parser & Fashion Taxonomy", () => {
  it("extracts shades, fabrics, crafts, occasions, styles, motifs, and INR price bounds", () => {
    const emerald = parseBridalSearchQuery("Emerald green silk under 50000");
    expect(emerald.extractedShades).toContain("Emerald");
    expect(emerald.extractedColorFamilies).toContain("Emerald & Sage");
    expect(emerald.extractedFabrics).toContain("Silk");
    expect(emerald.maxPricePaise).toBe(5000000);

    const royal = parseBridalSearchQuery("Royal maroon velvet bridal lehenga");
    expect(royal.extractedStyles).toContain("Royal");
    expect(royal.extractedShades).toContain("Maroon");
    expect(royal.extractedFabrics).toContain("Velvet");
    expect(royal.extractedOccasions).toContain("Wedding");
    expect(royal.extractedCategorySlugs).toContain("bridal-lehengas");

    const champagne = parseBridalSearchQuery("Champagne gold reception outfit");
    expect(champagne.extractedShades).toContain("Champagne");
    expect(champagne.extractedOccasions).toContain("Reception");

    const pastel = parseBridalSearchQuery("Pastel pink floral embroidery");
    expect(pastel.extractedPaletteTones).toContain("Pastel");
    expect(pastel.extractedColorFamilies).toContain("Rose & Pink");
    expect(pastel.extractedMotifs).toContain("Floral");

    const heavy = parseBridalSearchQuery("Heavy zardozi wedding dupatta");
    expect(heavy.extractedEmbellishmentLevels).toContain("Heavy");
    expect(heavy.extractedEmbroidery).toContain("Zardozi");
    expect(heavy.extractedCategorySlugs).toContain("heritage-dupattas");

    const haldi = parseBridalSearchQuery("Yellow gota patti outfit for haldi");
    expect(haldi.extractedEmbroidery).toContain("Gota Patti");
    expect(haldi.extractedOccasions).toContain("Haldi");
    expect(haldi.extractedColorFamilies).toContain("Peach & Terracotta");

    const minimal = parseBridalSearchQuery("Minimal ivory outfit for engagement");
    expect(minimal.extractedStyles).toContain("Minimalist");
    expect(minimal.extractedShades).toContain("Ivory");
    expect(minimal.extractedOccasions).toContain("Engagement");

    const redGold = parseBridalSearchQuery("Red and gold traditional bridal wear");
    expect(redGold.extractedStyles).toContain("Traditional");
    expect(redGold.extractedColorFamilies).toContain("Crimson & Maroon");
    expect(redGold.extractedColorFamilies).toContain("Antique Gold & Metallic");

    const budgetLakh = parseBridalSearchQuery("bridal lehenga below 1.2 lakh");
    expect(budgetLakh.maxPricePaise).toBe(12000000);
  });

  it("normalizes bridal spelling variations & resolves exotic hex definitions", () => {
    const typo = parseBridalSearchQuery("lehnga in jari zardosi and banarsi silk");
    expect(typo.normalizedQuery).toContain("lehenga");
    expect(typo.normalizedQuery).toContain("zari");
    expect(typo.normalizedQuery).toContain("zardozi");
    expect(typo.normalizedQuery).toContain("banarasi");

    const sindoori = resolveColorDefinition("Sindoori Crimson");
    expect(sindoori.colorFamily).toBe("Crimson & Maroon");
    expect(sindoori.hexPrimary).toBe("#B21F28");

    expect(BRIDAL_COLOR_TAXONOMY.length).toBeGreaterThanOrEqual(40);
  });
});

describe("Official @elastic/elasticsearch Index Definition, Alias Rebuild & Query Builder", () => {
  it("builds versioned index analyzers (synonym_graph + edge_ngram) and structured query", () => {
    const def = buildProductIndexDefinition(["lehenga, lehnga", "zari, jari"]);
    expect(def.settings?.analysis?.filter).toHaveProperty("bridal_synonyms");
    expect(def.settings?.analysis?.analyzer).toHaveProperty("bridal_autocomplete_index");
    expect(def.mappings?.properties).toHaveProperty("primaryShade");
    expect(def.mappings?.properties).toHaveProperty("fabrics");

    const parsed = parseBridalSearchQuery("Maroon velvet lehenga under 150000");
    const req = buildElasticsearchSearchRequest({
      queryText: parsed.rawQuery,
      parsedIntent: parsed,
      filters: {
        fabrics: ["Velvet"],
        shades: ["Maroon"],
      },
      relatedShadeClusters: [{ matchedShades: ["maroon", "burgundy"], boostWeight: 0.68 }],
      sort: "relevance",
      page: 1,
      pageSize: 12,
    });

    expect(req.aggs).toHaveProperty("shades");
    expect(req.aggs).toHaveProperty("fabrics");
    expect(req.aggs).toHaveProperty("priceRangeBuckets");
    expect(JSON.stringify(req.query)).toContain("Maroon");
    expect(JSON.stringify(req.query)).toContain("15000000");
  });

  it("rebuilds versioned index, bulk indexes, and atomically swaps active alias via mocked ES client", async () => {
    const createMock = vi.fn().mockResolvedValue({ acknowledged: true });
    const bulkMock = vi.fn().mockResolvedValue({ errors: false, items: [] });
    const refreshMock = vi.fn().mockResolvedValue({});
    const getAliasMock = vi.fn().mockResolvedValue({ yashi_products_v1: { aliases: {} } });
    const updateAliasesMock = vi.fn().mockResolvedValue({ acknowledged: true });
    const catIndicesMock = vi
      .fn()
      .mockResolvedValue([
        { index: "yashi_products_v999" },
        { index: "yashi_products_v2" },
        { index: "yashi_products_v1" },
      ]);
    const deleteIdxMock = vi.fn().mockResolvedValue({ acknowledged: true });

    const mockClient = {
      indices: {
        create: createMock,
        refresh: refreshMock,
        getAlias: getAliasMock,
        updateAliases: updateAliasesMock,
        delete: deleteIdxMock,
      },
      bulk: bulkMock,
      cat: { indices: catIndicesMock },
    } as unknown as Client;

    const sampleDoc = {
      id: "prod_1",
      slug: "maharani-crimson-lehenga",
      name: "Maharani Crimson Lehenga",
      nameSuggest: "Maharani Crimson Lehenga",
      skuList: ["YB-BL-001"],
      shortDescription: "Handcrafted raw silk lehenga",
      fullDescription: "Hand-embroidered bridal lehenga in raw silk with zardozi work.",
      basePricePaise: 14500000,
      originalPricePaise: null,
      hasDiscount: false,
      discountPercent: 0,
      categoryId: "cat_1",
      categorySlug: "bridal-lehengas",
      categoryName: "Bridal Lehengas",
      collectionIds: ["col_1"],
      collectionSlugs: ["royal-zardozi-2026"],
      collectionNames: ["Royal Zardozi 2026"],
      primaryColorFamily: "Crimson & Maroon",
      primaryShade: "Sindoori Crimson",
      primaryColorHex: "#B21F28",
      secondaryShade: null,
      secondaryColorHex: null,
      metallicAccent: "Antique Gold",
      isDualTone: false,
      isMulticolour: false,
      paletteTone: "Jewel-Tone",
      shades: ["Sindoori Crimson"],
      colorFamilies: ["Crimson & Maroon"],
      fabrics: ["Raw Silk"],
      embroideryTechniques: ["Zardozi"],
      occasions: ["Wedding"],
      styles: ["Royal"],
      motifs: ["Architectural"],
      embellishmentLevel: "Heavy",
      silhouette: "24-Kali Bridal Lehenga",
      neckline: "Sweetheart",
      sleeveStyle: "Full Embellished",
      borderStyle: "Hand-Finished Zari Border",
      customizationAvailable: true,
      variantColors: ["Sindoori Crimson"],
      variantSizes: ["Custom Bespoke"],
      isActive: true,
      isArchived: false,
      isFeatured: true,
      isNewArrival: true,
      has3dModel: false,
      searchPopularityScore: 30,
      primaryImageUrl: "https://res.cloudinary.com/example/image/upload/v1/sample.jpg",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const res = await rebuildElasticsearchIndexWithAlias([sampleDoc], ["lehenga, lehnga"], mockClient);
    expect(res.indexedCount).toBe(1);
    expect(res.versionedIndex).toMatch(/^yashi_products_v\d+/);
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(bulkMock).toHaveBeenCalledTimes(1);
    expect(updateAliasesMock).toHaveBeenCalledWith({
      actions: [
        { remove: { index: "yashi_products_v1", alias: "yashi_products_active" } },
        { add: { index: res.versionedIndex, alias: "yashi_products_active" } },
      ],
    });
    expect(deleteIdxMock).toHaveBeenCalledWith({ index: ["yashi_products_v1"] });
  });
});

describe("Discovery Engine Failover, Ranking & Multi-Select OR/AND Facets", () => {
  it("falls back automatically to PostgreSQL engine on Elasticsearch outage and preserves exact shade ranking & facets", async () => {
    vi.resetModules();

    const mockProducts = [
      {
        id: "p_maroon",
        slug: "regal-maroon-velvet-lehenga",
        name: "Regal Maroon Velvet Bridal Lehenga",
        shortDescription: "Maroon micro-velvet lehenga with zardozi",
        fullDescription: "Handcrafted wedding wear in maroon velvet with antique gold zardozi.",
        basePricePaise: 9500000,
        originalPricePaise: 11000000,
        categoryId: "cat_lehengas",
        category: { id: "cat_lehengas", name: "Bridal Lehengas", slug: "bridal-lehengas" },
        images: [],
        variants: [{ id: "v1", name: "Maroon", sku: "YB-BL-009", attributes: { Color: "Maroon", Size: "Custom Bespoke" }, isActive: true }],
        model3d: null,
        collections: [{ collection: { id: "c1", name: "Royal Zardozi 2026", slug: "royal-zardozi-2026" } }],
        attributes: { Color: "Maroon", Fabric: "Velvet", Craft: "Zardozi" },
        specifications: {},
        isActive: true,
        isFeatured: false,
        isNewArrival: true,
        isArchived: false,
        primaryColorFamily: "Crimson & Maroon",
        primaryShade: "Maroon",
        primaryColorHex: "#6B1D24",
        secondaryShade: null,
        secondaryColorHex: null,
        metallicAccent: "Antique Gold",
        isDualTone: false,
        isMulticolour: false,
        paletteTone: "Jewel-Tone",
        fabrics: ["Velvet"],
        embroideryTechniques: ["Zardozi"],
        occasions: ["Wedding"],
        styles: ["Royal", "Regal"],
        motifs: ["Architectural"],
        embellishmentLevel: "Heavy",
        silhouette: "24-Kali Bridal Lehenga",
        neckline: "Sweetheart",
        sleeveStyle: "Full Embellished",
        borderStyle: "Hand-Finished Zari Border",
        customizationAvailable: true,
        searchPopularityScore: 10,
        createdAt: new Date("2026-12-20T00:00:00Z"),
        updatedAt: new Date("2026-12-20T00:00:00Z"),
      },
      {
        id: "p_burgundy",
        slug: "burgundy-silk-gown",
        name: "Burgundy Raw Silk Lehenga",
        shortDescription: "Burgundy lehenga",
        fullDescription: "Burgundy silk bridal ensemble.",
        basePricePaise: 7200000,
        originalPricePaise: null,
        categoryId: "cat_lehengas",
        category: { id: "cat_lehengas", name: "Bridal Lehengas", slug: "bridal-lehengas" },
        images: [],
        variants: [{ id: "v2", name: "Burgundy", sku: "YB-BL-010", attributes: { Color: "Burgundy", Size: "S / M" }, isActive: true }],
        model3d: null,
        collections: [],
        attributes: { Color: "Burgundy", Fabric: "Raw Silk", Craft: "Resham" },
        specifications: {},
        isActive: true,
        isFeatured: true,
        isNewArrival: false,
        isArchived: false,
        primaryColorFamily: "Crimson & Maroon",
        primaryShade: "Burgundy",
        primaryColorHex: "#6D1A2B",
        secondaryShade: null,
        secondaryColorHex: null,
        metallicAccent: null,
        isDualTone: false,
        isMulticolour: false,
        paletteTone: "Jewel-Tone",
        fabrics: ["Raw Silk"],
        embroideryTechniques: ["Resham"],
        occasions: ["Reception"],
        styles: ["Traditional"],
        motifs: ["Floral"],
        embellishmentLevel: "Medium",
        silhouette: "24-Kali Bridal Lehenga",
        neckline: "Sweetheart",
        sleeveStyle: null,
        borderStyle: null,
        customizationAvailable: true,
        searchPopularityScore: 30,
        createdAt: new Date("2026-12-10T00:00:00Z"),
        updatedAt: new Date("2026-12-10T00:00:00Z"),
      },
      {
        id: "p_emerald",
        slug: "emerald-silk-anarkali",
        name: "Emerald Silk Anarkali",
        shortDescription: "Budget emerald silk outfit",
        fullDescription: "Emerald pure silk festive anarkali.",
        basePricePaise: 4200000,
        originalPricePaise: null,
        categoryId: "cat_anarkalis",
        category: { id: "cat_anarkalis", name: "Trousseau Anarkalis", slug: "trousseau-anarkalis" },
        images: [],
        variants: [{ id: "v3", name: "Emerald", sku: "YB-TA-003", attributes: { Color: "Emerald", Size: "S / M" }, isActive: true }],
        model3d: null,
        collections: [],
        attributes: { Color: "Emerald", Fabric: "Pure Silk", Craft: "Gota Patti" },
        specifications: {},
        isActive: true,
        isFeatured: false,
        isNewArrival: true,
        isArchived: false,
        primaryColorFamily: "Emerald & Sage",
        primaryShade: "Emerald",
        primaryColorHex: "#196146",
        secondaryShade: null,
        secondaryColorHex: null,
        metallicAccent: "Antique Gold",
        isDualTone: false,
        isMulticolour: false,
        paletteTone: "Jewel-Tone",
        fabrics: ["Pure Silk"],
        embroideryTechniques: ["Gota Patti"],
        occasions: ["Mehendi", "Sangeet"],
        styles: ["Traditional"],
        motifs: ["Floral"],
        embellishmentLevel: "Medium",
        silhouette: "Flared Floor Anarkali",
        neckline: null,
        sleeveStyle: null,
        borderStyle: null,
        customizationAvailable: true,
        searchPopularityScore: 15,
        createdAt: new Date("2026-12-25T00:00:00Z"),
        updatedAt: new Date("2026-12-25T00:00:00Z"),
      },
    ];

    vi.doMock("@repo/database", () => ({
      Prisma: {},
      prisma: {
        product: { findMany: vi.fn().mockResolvedValue(mockProducts) },
        category: {
          findMany: vi.fn().mockResolvedValue([
            { id: "cat_lehengas", name: "Bridal Lehengas", slug: "bridal-lehengas", _count: { products: 2 } },
            { id: "cat_anarkalis", name: "Trousseau Anarkalis", slug: "trousseau-anarkalis", _count: { products: 1 } },
          ]),
        },
        searchColorDefinition: { findMany: vi.fn().mockResolvedValue([]) },
        searchSynonymRule: { findMany: vi.fn().mockResolvedValue([]) },
      },
    }));

    const { discoverProducts } = await import("../../packages/services/src/search.service");

    // Failing Elasticsearch client triggers seamless fallback
    const failingEsClient = {
      search: vi.fn().mockRejectedValue(new Error("ECONNREFUSED Elasticsearch unreachable")),
    } as unknown as Client;

    const maroonRes = await discoverProducts({ q: "royal maroon velvet bridal lehenga" }, failingEsClient);
    expect(maroonRes.engine).toBe("postgres_fallback");
    expect(maroonRes.items[0]!.slug).toBe("regal-maroon-velvet-lehenga");

    // Price constraint NLP test
    const budgetEmerald = await discoverProducts({ q: "emerald green silk under 50000" }, null);
    expect(budgetEmerald.items.map((p) => p.slug)).toEqual(["emerald-silk-anarkali"]);

    // OR within shade group & dynamic counts preserved
    const orShades = await discoverProducts({ shades: "Maroon,Burgundy" }, null);
    expect(orShades.total).toBe(2);
    expect(orShades.facets.shades.find((s) => s.shadeName === "Emerald")?.count).toBe(1);

    // Typo-tolerant fuzzy match finds Zardozi piece directly
    const fuzzyZardozi = await discoverProducts({ q: "zardzzi" }, null);
    expect(fuzzyZardozi.total).toBe(1);
    expect(fuzzyZardozi.items[0]!.slug).toBe("regal-maroon-velvet-lehenga");

    // Spelling suggestion on misspelled 0-hit scoped search
    const misspelled = await discoverProducts({ q: "zardzzi", categories: "trousseau-anarkalis" }, null);
    expect(misspelled.total).toBe(0);
    expect(misspelled.didYouMean).toBe("zardozi");
  });
});
