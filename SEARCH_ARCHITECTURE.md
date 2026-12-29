# Yashi Bridal — Elasticsearch & Hybrid Discovery Architecture

## 1. Overview & Hosting Cost Analysis

Yashi Bridal separates relational source-of-truth persistence (**Neon PostgreSQL**) from fashion-specific full-text search and faceted discovery (**Elasticsearch via the official `@elastic/elasticsearch` v9 SDK**), backed by a zero-cost **PostgreSQL `pg_trgm` + GIN + deterministic NLP fallback engine**.

### Verified Managed Elasticsearch Hosting Costs (Checked Dec 2026)

Per project infrastructure constraints (**no Docker, no EC2, no always-running dedicated self-hosted search servers, ₹0 recurring infrastructure baseline**):

| Provider / Option | Permanent Free Tier? | Trial / Entry Pricing | Fit for Yashi Bridal |
| :--- | :--- | :--- | :--- |
| **Elastic Cloud Serverless** | **No** | 14-day free trial; post-trial usage-based billing per Ingest VCU, Search VCU & Storage GB/month (~$0.095+/hr active search compute) | Best when budget approves managed serverless ES scaling |
| **Elastic Cloud Hosted** | **No** | 14-day free trial; Standard starts ~$95–99/month | Over-provisioned for a few hundred SKUs |
| **Bonsai Managed ES/OpenSearch** | **No perpetual production tier** | Staging starts ~$15/month (1GB RAM / 1GB storage); Standard plans $20–$250+/month | Low-cost managed option if dedicated ES SLA is approved |
| **PostgreSQL `pg_trgm` + GIN + FTS Fallback** | **Included in Neon Free Tier** | ₹0 incremental cost (0.5 GB storage / 100 CU-hr/month on Neon) | Active automatic primary/fallback when `ELASTICSEARCH_URL` / `ELASTICSEARCH_CLOUD_ID` is unset or unreachable |

**Resulting Zero-Risk Design:**
- The `@elastic/elasticsearch` client (`packages/integrations/src/elasticsearch.ts`) activates automatically whenever `ELASTICSEARCH_URL` or `ELASTICSEARCH_CLOUD_ID` (+ `ELASTICSEARCH_API_KEY`) is configured in server environment variables.
- If Elasticsearch is unconfigured (₹0 baseline mode) or suffers an outage / timeout (`ELASTICSEARCH_TIMEOUT_MS`, default `2500ms`), all discovery endpoints (`/api/search`, `/api/products`, `/search`, `/products`, `/categories/[slug]`, `/collections/[slug]`) seamlessly fail over to the PostgreSQL `pg_trgm` trigram + multi-signal bridal scoring engine with identical response contracts, colour swatches, and faceted counts.

---

## 2. Denormalized Search Document & Mappings

Single denormalized document per active non-archived product (`ProductSearchDocument`):

- **Identity & SKUs:** `id` (`keyword`), `slug` (`keyword`), `skuList` (`keyword` with `lowercase_normalizer`).
- **Text & Prefix:**
  - `name`: analyzed with `bridal_index_analyzer` + subfields `.keyword` (`lowercase_normalizer`) and `.autocomplete` (`edge_ngram` 2..20 via `bridal_autocomplete_index`).
  - `nameSuggest`: `search_as_you_type` for instant phrase prefix completion.
  - `categoryName`, `collectionNames`, `shortDescription`, `fullDescription`: `bridal_index_analyzer`.
- **Fashion Discovery Facets (`keyword` + optional `.text`):**
  - **Colours:** `primaryColorFamily`, `primaryShade` (+ `.text` / `.lower`), `primaryColorHex`, `secondaryShade`, `secondaryColorHex`, `metallicAccent`, `isDualTone`, `isMulticolour`, `paletteTone`, `shades[]`, `colorFamilies[]`.
  - **Materials & Craft:** `fabrics[]`, `embroideryTechniques[]`.
  - **Occasion & Aesthetic:** `occasions[]`, `styles[]`, `motifs[]`, `embellishmentLevel`.
  - **Garment Construction:** `silhouette`, `neckline`, `sleeveStyle`, `borderStyle`, `customizationAvailable`.
  - **Variants & Flags:** `variantColors[]`, `variantSizes[]`, `isFeatured`, `isNewArrival`, `hasDiscount`, `has3dModel`.
- **Pricing & Signals:** `basePricePaise` (`long`), `originalPricePaise` (`long`), `discountPercent` (`integer`), `searchPopularityScore` (`integer`).

---

## 3. Custom Analyzers & Weighted Synonym Design

1. **`bridal_index_analyzer` / `bridal_search_analyzer`:**
   `standard` tokenizer -> `lowercase` -> `asciifolding` -> `bridal_synonyms` (`synonym_graph`, lenient) -> `porter_stem`.
2. **Equivalent Synonyms (`EQUIVALENT`, weight `1.0`):**
   Compiled dynamically from the database `SearchSynonymRule` table (editable via Admin `/search`):
   - `lehenga, lehnga, lehanga, lengha, ghagra`
   - `dupatta, dupata, odhni, chunni, veil`
   - `zari, jari` / `zardozi, zardosi, jardosi`
   - `bridal, wedding wear, wedding, dulhan`
   - `banarasi, banarsi, varanasi silk` / `kanjivaram, kanjeevaram`
3. **Weighted Shade Clusters (`RELATED_WEIGHTED`, weight `0.62–0.68`):**
   Kept outside strict equivalence so related shades never masquerade as exact colours:
   - `ivory, off-white, cream, champagne, pearl` (boost `0.65`)
   - `maroon, burgundy, wine, crimson, ruby, scarlet` (boost `0.68`)
   Matches exact `primaryShade` at `boost: 11` while applying a gentle secondary cluster boost (`0.68 * 4 ≈ 2.7`) to related tones.

---

## 4. Relevance Ranking & Natural-Language Query Parsing

### Deterministic NLP Parser (`packages/utils/src/search-parser.ts`)
Zero external LLM calls required (`<1ms` parsing latency):
- **Price Constraints:** `"emerald green silk under 50000"`, `"below 1.2 lakh"`, `"between 40k and 80k"`, `"above 1 lakh"` -> `minPricePaise` / `maxPricePaise`.
- **Colour, Fabric, Craft, Occasion, Style & Motif Extraction:** Longest-phrase match across `BRIDAL_COLOR_TAXONOMY`, `BRIDAL_FABRICS`, `BRIDAL_EMBROIDERY_TECHNIQUES`, `BRIDAL_OCCASIONS`, `BRIDAL_STYLES`, `BRIDAL_MOTIFS`.
- **SKU Detection:** Automatic extraction of `YB-...` garment reference codes.

### Field Priority Hierarchy
1. Exact SKU (`^30`) & Exact lowercase product name (`^25`)
2. Product name phrase (`match_phrase`, `^16`)
3. Exact `primaryShade` & `categoryName` (`^10–12`)
4. Fabrics & Embroidery techniques (`^7.5–8`)
5. Occasions, Styles, Motifs, Collections (`^5–6`)
6. Descriptions (`shortDescription^3.5`, `fullDescription^2`) & prefix `name.autocomplete` (`^3`)
7. Controlled `AUTO` fuzzy (`prefix_length: 2`, `^1.4`)
8. Tie-breaker `function_score` (`isFeatured` + `log1p(searchPopularityScore)`) — strictly bounded so relevance always outranks popularity.

### Faceted Filtering Logic
- **OR within each filter group** (e.g., selecting `Crimson` + `Maroon` returns pieces matching either shade).
- **AND across filter groups** (e.g., `[Crimson OR Maroon]` AND `[Velvet OR Raw Silk]` AND `[Under ₹1,00,000]`).
- Dynamic facet counts exclude only the current group's selection so users see accurate alternative counts before toggling.

---

## 5. Synchronization, Zero-Downtime Alias Reindexing & Recovery

- **Versioned Indices + Alias:** Full rebuilds create `${ELASTICSEARCH_INDEX_PREFIX}_v<timestamp>`, bulk index in 500-document batches, refresh, and atomically swap `${ELASTICSEARCH_INDEX_PREFIX}_active` via `indices.updateAliases` while retaining the 2 most recent versioned indices for rollback.
- **Durable Retry Outbox (`SearchSyncJob`):** Product create/update/archive and Category/Collection updates call `syncProductToSearchIndex`. Any transient Elasticsearch failure stores `FAILED` + exponential backoff `nextRetryAt` (`30s * 2^attempt`, capped at `30m`), retryable on demand from Admin `/search`.
- **PostgreSQL Automatic Failover:** If `ping` fails or a query throws/times out, discovery transparently switches to PostgreSQL `pg_trgm` + normalized scoring without errors or blank screens.

---

## 6. Security & SEO Safeguards

- `ELASTICSEARCH_URL`, `ELASTICSEARCH_CLOUD_ID`, `ELASTICSEARCH_API_KEY`, `ELASTICSEARCH_USERNAME`, and `ELASTICSEARCH_PASSWORD` exist strictly on the server and `@elastic/elasticsearch` is marked in `serverExternalPackages` in both `client/next.config.ts` and `admin/next.config.ts`.
- Admin search management endpoints require Better Auth session verification + server-side role authorization (`SUPER_ADMIN` / `CATALOG_MANAGER` / `ANALYST`).
- Storefront `/search` sets `robots: { index: false, follow: true }` while product, category, and collection routes remain SSR-rendered and canonical.
