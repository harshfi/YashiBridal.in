import { Client, type estypes, type Transport } from "@elastic/elasticsearch";
import type { ParsedBridalIntent, ProductSearchDocument } from "@repo/types";

export interface ElasticsearchRuntimeConfig {
  url?: string;
  cloudId?: string;
  apiKey?: string;
  username?: string;
  password?: string;
  indexPrefix: string;
  timeoutMs: number;
}

const globalForEs = globalThis as unknown as {
  esClient?: Client;
  esConfigSignature?: string;
};

export function getElasticsearchConfig(): ElasticsearchRuntimeConfig {
  return {
    url: process.env.ELASTICSEARCH_URL?.trim() || undefined,
    cloudId: process.env.ELASTICSEARCH_CLOUD_ID?.trim() || undefined,
    apiKey: process.env.ELASTICSEARCH_API_KEY?.trim() || undefined,
    username: process.env.ELASTICSEARCH_USERNAME?.trim() || undefined,
    password: process.env.ELASTICSEARCH_PASSWORD?.trim() || undefined,
    indexPrefix: (process.env.ELASTICSEARCH_INDEX_PREFIX?.trim() || "yashi_products").replace(
      /[^a-z0-9_-]/gi,
      "_"
    ),
    timeoutMs: Math.min(
      15000,
      Math.max(300, Number(process.env.ELASTICSEARCH_TIMEOUT_MS || "2500") || 2500)
    ),
  };
}

export function isElasticsearchConfigured(): boolean {
  const cfg = getElasticsearchConfig();
  return Boolean(cfg.url || cfg.cloudId);
}

export function getElasticsearchAliasName(): string {
  const cfg = getElasticsearchConfig();
  return `${cfg.indexPrefix}_active`;
}

export function createElasticsearchClient(options?: {
  Transport?: typeof Transport;
  url?: string;
  cloudId?: string;
  apiKey?: string;
}): Client | null {
  const cfg = getElasticsearchConfig();
  const url = options?.url ?? cfg.url;
  const cloudId = options?.cloudId ?? cfg.cloudId;
  const apiKey = options?.apiKey ?? cfg.apiKey;

  if (!url && !cloudId && !options?.Transport) {
    return null;
  }

  const auth = apiKey
    ? { apiKey }
    : cfg.username && cfg.password
      ? { username: cfg.username, password: cfg.password }
      : undefined;

  if (cloudId) {
    return new Client({
      cloud: { id: cloudId },
      auth,
      requestTimeout: cfg.timeoutMs,
      maxRetries: 2,
      ...(options?.Transport ? { Transport: options.Transport } : {}),
    });
  }

  return new Client({
    node: url || "http://localhost:9200",
    auth,
    requestTimeout: cfg.timeoutMs,
    maxRetries: 2,
    ...(options?.Transport ? { Transport: options.Transport } : {}),
  });
}

export function getSharedElasticsearchClient(overrideClient?: Client | null): Client | null {
  if (overrideClient !== undefined) return overrideClient;
  const cfg = getElasticsearchConfig();
  if (!cfg.url && !cfg.cloudId) return null;

  const signature = `${cfg.url ?? ""}|${cfg.cloudId ?? ""}|${cfg.apiKey ? "key" : ""}|${cfg.timeoutMs}`;
  if (!globalForEs.esClient || globalForEs.esConfigSignature !== signature) {
    globalForEs.esClient = createElasticsearchClient() ?? undefined;
    globalForEs.esConfigSignature = signature;
  }
  return globalForEs.esClient ?? null;
}

export function buildProductIndexDefinition(
  equivalentSynonymLines: string[]
): estypes.IndicesCreateRequest {
  const synonymLines =
    equivalentSynonymLines.length > 0
      ? equivalentSynonymLines
      : [
          "lehenga, lehnga, lehanga, lengha, ghagra",
          "dupatta, dupata, odhni, chunni",
          "zari, jari",
          "zardozi, zardosi, jardosi",
          "bridal, wedding wear, dulhan",
          "banarasi, banarsi",
        ];

  return {
    index: `${getElasticsearchConfig().indexPrefix}_template`,
    settings: {
      number_of_shards: 1,
      number_of_replicas: 0,
      index: {
        max_ngram_diff: 18,
      },
      analysis: {
        normalizer: {
          lowercase_normalizer: {
            type: "custom",
            filter: ["lowercase", "asciifolding"],
          },
        },
        filter: {
          bridal_synonyms: {
            type: "synonym_graph",
            synonyms: synonymLines,
            lenient: true,
          },
          edge_ngram_filter: {
            type: "edge_ngram",
            min_gram: 2,
            max_gram: 20,
          },
        },
        analyzer: {
          bridal_index_analyzer: {
            type: "custom",
            tokenizer: "standard",
            filter: ["lowercase", "asciifolding", "bridal_synonyms", "porter_stem"],
          },
          bridal_search_analyzer: {
            type: "custom",
            tokenizer: "standard",
            filter: ["lowercase", "asciifolding", "bridal_synonyms", "porter_stem"],
          },
          bridal_autocomplete_index: {
            type: "custom",
            tokenizer: "standard",
            filter: ["lowercase", "asciifolding", "edge_ngram_filter"],
          },
          bridal_autocomplete_search: {
            type: "custom",
            tokenizer: "standard",
            filter: ["lowercase", "asciifolding"],
          },
        },
      },
    },
    mappings: {
      properties: {
        id: { type: "keyword" },
        slug: { type: "keyword" },
        name: {
          type: "text",
          analyzer: "bridal_index_analyzer",
          search_analyzer: "bridal_search_analyzer",
          fields: {
            keyword: { type: "keyword", normalizer: "lowercase_normalizer" },
            autocomplete: {
              type: "text",
              analyzer: "bridal_autocomplete_index",
              search_analyzer: "bridal_autocomplete_search",
            },
          },
        },
        nameSuggest: { type: "search_as_you_type" },
        skuList: { type: "keyword", normalizer: "lowercase_normalizer" },
        shortDescription: {
          type: "text",
          analyzer: "bridal_index_analyzer",
          search_analyzer: "bridal_search_analyzer",
        },
        fullDescription: {
          type: "text",
          analyzer: "bridal_index_analyzer",
          search_analyzer: "bridal_search_analyzer",
        },
        basePricePaise: { type: "long" },
        originalPricePaise: { type: "long" },
        hasDiscount: { type: "boolean" },
        discountPercent: { type: "integer" },
        categoryId: { type: "keyword" },
        categorySlug: { type: "keyword" },
        categoryName: {
          type: "text",
          analyzer: "bridal_index_analyzer",
          search_analyzer: "bridal_search_analyzer",
          fields: { keyword: { type: "keyword" } },
        },
        collectionIds: { type: "keyword" },
        collectionSlugs: { type: "keyword" },
        collectionNames: {
          type: "text",
          analyzer: "bridal_index_analyzer",
          search_analyzer: "bridal_search_analyzer",
          fields: { keyword: { type: "keyword" } },
        },
        primaryColorFamily: {
          type: "keyword",
          fields: { text: { type: "text", analyzer: "bridal_index_analyzer" } },
        },
        primaryShade: {
          type: "keyword",
          fields: {
            text: { type: "text", analyzer: "bridal_index_analyzer" },
            lower: { type: "keyword", normalizer: "lowercase_normalizer" },
          },
        },
        primaryColorHex: { type: "keyword" },
        secondaryShade: {
          type: "keyword",
          fields: { text: { type: "text", analyzer: "bridal_index_analyzer" } },
        },
        secondaryColorHex: { type: "keyword" },
        metallicAccent: { type: "keyword" },
        isDualTone: { type: "boolean" },
        isMulticolour: { type: "boolean" },
        paletteTone: { type: "keyword" },
        shades: {
          type: "keyword",
          fields: { text: { type: "text", analyzer: "bridal_index_analyzer" } },
        },
        colorFamilies: {
          type: "keyword",
          fields: { text: { type: "text", analyzer: "bridal_index_analyzer" } },
        },
        fabrics: {
          type: "keyword",
          fields: { text: { type: "text", analyzer: "bridal_index_analyzer" } },
        },
        embroideryTechniques: {
          type: "keyword",
          fields: { text: { type: "text", analyzer: "bridal_index_analyzer" } },
        },
        occasions: {
          type: "keyword",
          fields: { text: { type: "text", analyzer: "bridal_index_analyzer" } },
        },
        styles: {
          type: "keyword",
          fields: { text: { type: "text", analyzer: "bridal_index_analyzer" } },
        },
        motifs: {
          type: "keyword",
          fields: { text: { type: "text", analyzer: "bridal_index_analyzer" } },
        },
        embellishmentLevel: { type: "keyword" },
        silhouette: { type: "keyword" },
        neckline: { type: "keyword" },
        sleeveStyle: { type: "keyword" },
        borderStyle: { type: "keyword" },
        customizationAvailable: { type: "boolean" },
        variantColors: { type: "keyword" },
        variantSizes: { type: "keyword" },
        isActive: { type: "boolean" },
        isArchived: { type: "boolean" },
        isFeatured: { type: "boolean" },
        isNewArrival: { type: "boolean" },
        has3dModel: { type: "boolean" },
        searchPopularityScore: { type: "integer" },
        primaryImageUrl: { type: "keyword", index: false },
        createdAt: { type: "date" },
        updatedAt: { type: "date" },
      },
    },
  };
}

export interface EsProductFilterInput {
  categories?: string[];
  collections?: string[];
  colorFamilies?: string[];
  shades?: string[];
  fabrics?: string[];
  embroidery?: string[];
  occasions?: string[];
  styles?: string[];
  motifs?: string[];
  embellishmentLevels?: string[];
  sizes?: string[];
  customizationAvailable?: boolean;
  featured?: boolean;
  newArrival?: boolean;
  discounted?: boolean;
  minPricePaise?: number;
  maxPricePaise?: number;
}

export interface WeightedRelatedCluster {
  matchedShades: string[];
  boostWeight: number;
}

export function buildFilterClauses(
  filters: EsProductFilterInput,
  omitKey?: keyof EsProductFilterInput
): estypes.QueryDslQueryContainer[] {
  const clauses: estypes.QueryDslQueryContainer[] = [
    { term: { isActive: true } },
    { term: { isArchived: false } },
  ];

  if (omitKey !== "categories" && filters.categories?.length) {
    clauses.push({ terms: { categorySlug: filters.categories } });
  }
  if (omitKey !== "collections" && filters.collections?.length) {
    clauses.push({ terms: { collectionSlugs: filters.collections } });
  }
  if (omitKey !== "colorFamilies" && filters.colorFamilies?.length) {
    clauses.push({ terms: { colorFamilies: filters.colorFamilies } });
  }
  if (omitKey !== "shades" && filters.shades?.length) {
    clauses.push({ terms: { shades: filters.shades } });
  }
  if (omitKey !== "fabrics" && filters.fabrics?.length) {
    clauses.push({ terms: { fabrics: filters.fabrics } });
  }
  if (omitKey !== "embroidery" && filters.embroidery?.length) {
    clauses.push({ terms: { embroideryTechniques: filters.embroidery } });
  }
  if (omitKey !== "occasions" && filters.occasions?.length) {
    clauses.push({ terms: { occasions: filters.occasions } });
  }
  if (omitKey !== "styles" && filters.styles?.length) {
    clauses.push({ terms: { styles: filters.styles } });
  }
  if (omitKey !== "motifs" && filters.motifs?.length) {
    clauses.push({ terms: { motifs: filters.motifs } });
  }
  if (omitKey !== "embellishmentLevels" && filters.embellishmentLevels?.length) {
    clauses.push({ terms: { embellishmentLevel: filters.embellishmentLevels } });
  }
  if (omitKey !== "sizes" && filters.sizes?.length) {
    clauses.push({ terms: { variantSizes: filters.sizes } });
  }
  if (omitKey !== "customizationAvailable" && filters.customizationAvailable !== undefined) {
    clauses.push({ term: { customizationAvailable: filters.customizationAvailable } });
  }
  if (omitKey !== "featured" && filters.featured !== undefined) {
    clauses.push({ term: { isFeatured: filters.featured } });
  }
  if (omitKey !== "newArrival" && filters.newArrival !== undefined) {
    clauses.push({ term: { isNewArrival: filters.newArrival } });
  }
  if (omitKey !== "discounted" && filters.discounted !== undefined) {
    clauses.push({ term: { hasDiscount: filters.discounted } });
  }
  if (
    filters.minPricePaise !== undefined ||
    filters.maxPricePaise !== undefined
  ) {
    clauses.push({
      range: {
        basePricePaise: {
          ...(filters.minPricePaise !== undefined ? { gte: filters.minPricePaise } : {}),
          ...(filters.maxPricePaise !== undefined ? { lte: filters.maxPricePaise } : {}),
        },
      },
    });
  }

  return clauses;
}

export function buildElasticsearchSearchRequest(params: {
  queryText: string;
  parsedIntent: ParsedBridalIntent;
  filters: EsProductFilterInput;
  relatedShadeClusters?: WeightedRelatedCluster[];
  sort: "featured" | "relevance" | "newest" | "price_asc" | "price_desc" | "name_asc";
  page: number;
  pageSize: number;
}): estypes.SearchRequest {
  const { queryText, parsedIntent, filters, sort, page, pageSize } = params;
  const trimmed = queryText.trim();
  const baseFilters = buildFilterClauses({
    ...filters,
    minPricePaise: filters.minPricePaise ?? parsedIntent.minPricePaise,
    maxPricePaise: filters.maxPricePaise ?? parsedIntent.maxPricePaise,
  });

  let scoredQuery: estypes.QueryDslQueryContainer;

  if (trimmed) {
    const shouldClauses: estypes.QueryDslQueryContainer[] = [
      // 1. Exact SKU & Exact product name match
      { term: { skuList: { value: trimmed.toLowerCase(), boost: 30 } } },
      { term: { "name.keyword": { value: trimmed.toLowerCase(), boost: 25 } } },
      // 2. Exact & phrase name match
      { match_phrase: { name: { query: trimmed, slop: 1, boost: 16 } } },
      // 3. Multi-field weighted BM25 best_fields
      {
        multi_match: {
          query: trimmed,
          type: "best_fields",
          fields: [
            "name^12",
            "categoryName^10",
            "primaryShade^9",
            "shades^8.5",
            "primaryColorFamily^6.5",
            "fabrics.text^7.5",
            "embroideryTechniques.text^7.5",
            "occasions.text^6",
            "styles.text^5.5",
            "motifs.text^5",
            "collectionNames^5",
            "shortDescription^3.5",
            "fullDescription^2",
          ],
          tie_breaker: 0.3,
        },
      },
      // 4. Autocomplete prefix edge_ngram & search_as_you_type
      {
        multi_match: {
          query: trimmed,
          type: "bool_prefix",
          fields: ["nameSuggest^4", "name.autocomplete^3"],
        },
      },
      // 5. Controlled fuzzy matching (never over-fuzzy on short words)
      {
        multi_match: {
          query: parsedIntent.normalizedQuery || trimmed,
          fields: [
            "name^5",
            "categoryName^4",
            "primaryShade.text^3.5",
            "fabrics.text^3",
            "embroideryTechniques.text^3",
          ],
          fuzziness: "AUTO",
          prefix_length: 2,
          max_expansions: 25,
          boost: 1.4,
        },
      },
    ];

    // 6. Natural-language attribute intent boosts (prioritized exact shade > family > fabric/craft > occasion/style)
    if (parsedIntent.extractedShades.length > 0) {
      shouldClauses.push({
        terms: { primaryShade: parsedIntent.extractedShades, boost: 11 },
      });
      shouldClauses.push({
        terms: { shades: parsedIntent.extractedShades, boost: 8 },
      });
    }
    if (parsedIntent.extractedColorFamilies.length > 0) {
      shouldClauses.push({
        terms: { colorFamilies: parsedIntent.extractedColorFamilies, boost: 6 },
      });
    }
    if (parsedIntent.extractedFabrics.length > 0) {
      shouldClauses.push({
        terms: { fabrics: parsedIntent.extractedFabrics, boost: 8 },
      });
    }
    if (parsedIntent.extractedEmbroidery.length > 0) {
      shouldClauses.push({
        terms: { embroideryTechniques: parsedIntent.extractedEmbroidery, boost: 8 },
      });
    }
    if (parsedIntent.extractedOccasions.length > 0) {
      shouldClauses.push({
        terms: { occasions: parsedIntent.extractedOccasions, boost: 6 },
      });
    }
    if (parsedIntent.extractedStyles.length > 0) {
      shouldClauses.push({
        terms: { styles: parsedIntent.extractedStyles, boost: 5.5 },
      });
    }
    if (parsedIntent.extractedMotifs.length > 0) {
      shouldClauses.push({
        terms: { motifs: parsedIntent.extractedMotifs, boost: 5 },
      });
    }
    if (parsedIntent.extractedEmbellishmentLevels.length > 0) {
      shouldClauses.push({
        terms: { embellishmentLevel: parsedIntent.extractedEmbellishmentLevels, boost: 5 },
      });
    }
    if (parsedIntent.extractedPaletteTones.length > 0) {
      shouldClauses.push({
        terms: { paletteTone: parsedIntent.extractedPaletteTones, boost: 5 },
      });
    }
    if (parsedIntent.extractedCategorySlugs.length > 0) {
      shouldClauses.push({
        terms: { categorySlug: parsedIntent.extractedCategorySlugs, boost: 10 },
      });
    }

    // 7. Weighted related shade clusters (strictly smaller weight than exact shade!)
    for (const cluster of params.relatedShadeClusters ?? []) {
      if (cluster.matchedShades.length > 0) {
        shouldClauses.push({
          terms: {
            "primaryShade.lower": cluster.matchedShades.map((s) => s.toLowerCase()),
            boost: Math.max(0.5, cluster.boostWeight * 4),
          },
        });
      }
    }

    scoredQuery = {
      function_score: {
        query: {
          bool: {
            filter: baseFilters,
            should: shouldClauses,
            minimum_should_match: 1,
          },
        },
        functions: [
          {
            filter: { term: { isFeatured: true } },
            weight: 1.05,
          },
          {
            field_value_factor: {
              field: "searchPopularityScore",
              factor: 0.15,
              modifier: "log1p",
              missing: 0,
            },
          },
        ],
        score_mode: "sum",
        boost_mode: "sum",
      },
    };
  } else {
    scoredQuery = {
      bool: {
        filter: baseFilters,
      },
    };
  }

  const sortOrder: estypes.SortCombinations[] =
    sort === "price_asc"
      ? [{ basePricePaise: { order: "asc" } }, { createdAt: { order: "desc" } }]
      : sort === "price_desc"
        ? [{ basePricePaise: { order: "desc" } }, { createdAt: { order: "desc" } }]
        : sort === "name_asc"
          ? [{ "name.keyword": { order: "asc" } }]
          : sort === "newest"
            ? [{ createdAt: { order: "desc" } }]
            : sort === "relevance" && trimmed
              ? [{ _score: { order: "desc" } }, { isFeatured: { order: "desc" } }, { createdAt: { order: "desc" } }]
              : trimmed
                ? [{ _score: { order: "desc" } }, { isFeatured: { order: "desc" } }, { createdAt: { order: "desc" } }]
                : [{ isFeatured: { order: "desc" } }, { createdAt: { order: "desc" } }];

  return {
    index: getElasticsearchAliasName(),
    from: (page - 1) * pageSize,
    size: pageSize,
    track_total_hits: true,
    query: scoredQuery,
    sort: sortOrder,
    aggs: {
      categories: { terms: { field: "categorySlug", size: 30 } },
      collections: { terms: { field: "collectionSlugs", size: 30 } },
      colorFamilies: { terms: { field: "colorFamilies", size: 20 } },
      shades: { terms: { field: "primaryShade", size: 60 } },
      fabrics: { terms: { field: "fabrics", size: 30 } },
      embroidery: { terms: { field: "embroideryTechniques", size: 30 } },
      occasions: { terms: { field: "occasions", size: 20 } },
      styles: { terms: { field: "styles", size: 20 } },
      motifs: { terms: { field: "motifs", size: 20 } },
      embellishmentLevels: { terms: { field: "embellishmentLevel", size: 10 } },
      sizes: { terms: { field: "variantSizes", size: 25 } },
      featuredCount: { filter: { term: { isFeatured: true } } },
      newArrivalsCount: { filter: { term: { isNewArrival: true } } },
      discountedCount: { filter: { term: { hasDiscount: true } } },
      priceRangeBuckets: {
        range: {
          field: "basePricePaise",
          ranges: [
            { key: "under_50k", to: 5000000 },
            { key: "50k_to_100k", from: 5000000, to: 10000000 },
            { key: "above_100k", from: 10000000 },
          ],
        },
      },
      minPricePaise: { min: { field: "basePricePaise" } },
      maxPricePaise: { max: { field: "basePricePaise" } },
    },
  };
}

export async function indexProductDocument(
  doc: ProductSearchDocument,
  overrideClient?: Client | null
): Promise<void> {
  const client = getSharedElasticsearchClient(overrideClient);
  if (!client) return;

  await client.index({
    index: getElasticsearchAliasName(),
    id: doc.id,
    document: doc,
    refresh: "wait_for",
  });
}

export async function deleteProductDocument(
  productId: string,
  overrideClient?: Client | null
): Promise<void> {
  const client = getSharedElasticsearchClient(overrideClient);
  if (!client) return;

  try {
    await client.delete({
      index: getElasticsearchAliasName(),
      id: productId,
      refresh: "wait_for",
    });
  } catch (err: unknown) {
    const statusCode =
      typeof err === "object" && err !== null && "meta" in err
        ? (err as { meta?: { statusCode?: number } }).meta?.statusCode
        : undefined;
    if (statusCode !== 404) throw err;
  }
}

export async function rebuildElasticsearchIndexWithAlias(
  documents: ProductSearchDocument[],
  equivalentSynonymLines: string[],
  overrideClient?: Client | null
): Promise<{ versionedIndex: string; indexedCount: number; durationMs: number }> {
  const client = getSharedElasticsearchClient(overrideClient);
  if (!client) {
    throw new Error("Elasticsearch is not configured (ELASTICSEARCH_URL / ELASTICSEARCH_CLOUD_ID missing).");
  }

  const startedAt = Date.now();
  const cfg = getElasticsearchConfig();
  const aliasName = getElasticsearchAliasName();
  const versionedIndex = `${cfg.indexPrefix}_v${Date.now()}`;
  const definition = buildProductIndexDefinition(equivalentSynonymLines);

  await client.indices.create({
    ...definition,
    index: versionedIndex,
  });

  // Bulk upload in batches of 500
  const batchSize = 500;
  for (let i = 0; i < documents.length; i += batchSize) {
    const slice = documents.slice(i, i + batchSize);
    const operations = slice.flatMap((doc) => [
      { index: { _index: versionedIndex, _id: doc.id } },
      doc,
    ]);
    const bulkRes = await client.bulk({ operations });
    if (bulkRes.errors) {
      const firstErr = bulkRes.items.find((it) => it.index?.error)?.index?.error;
      throw new Error(
        `Bulk indexing error in ${versionedIndex}: ${firstErr?.reason ?? "unknown bulk error"}`
      );
    }
  }

  await client.indices.refresh({ index: versionedIndex });

  // Atomic alias swap from old backing indices -> new versionedIndex
  const existingAliasIndices: string[] = [];
  try {
    const aliasInfo = await client.indices.getAlias({ name: aliasName });
    existingAliasIndices.push(...Object.keys(aliasInfo));
  } catch {
    // Alias does not exist yet
  }

  const actions: estypes.IndicesUpdateAliasesAction[] = existingAliasIndices
    .filter((idx) => idx !== versionedIndex)
    .map((idx) => ({ remove: { index: idx, alias: aliasName } }));
  actions.push({ add: { index: versionedIndex, alias: aliasName } });

  await client.indices.updateAliases({ actions });

  // Prune old versioned indices keeping the 2 most recent for rollback safety
  try {
    const catIndices = await client.cat.indices({
      index: `${cfg.indexPrefix}_v*`,
      format: "json",
    });
    const sortedNames = catIndices
      .map((row) => row.index)
      .filter((name): name is string => Boolean(name))
      .sort()
      .reverse();
    const toDelete = sortedNames.slice(2);
    if (toDelete.length > 0) {
      await client.indices.delete({ index: toDelete });
    }
  } catch {
    // Ignore cleanup errors on serverless tiers where cat.indices may differ
  }

  return {
    versionedIndex,
    indexedCount: documents.length,
    durationMs: Date.now() - startedAt,
  };
}

export async function pingElasticsearch(
  overrideClient?: Client | null
): Promise<{ reachable: boolean; latencyMs: number | null; error?: string }> {
  const client = getSharedElasticsearchClient(overrideClient);
  if (!client) {
    return { reachable: false, latencyMs: null, error: "Elasticsearch not configured" };
  }
  const t0 = Date.now();
  try {
    await client.ping();
    return { reachable: true, latencyMs: Date.now() - t0 };
  } catch (err) {
    return {
      reachable: false,
      latencyMs: Date.now() - t0,
      error: err instanceof Error ? err.message : "Elasticsearch ping failed",
    };
  }
}
