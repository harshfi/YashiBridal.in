-- AlterTable
ALTER TABLE "AnalyticsEvent" ADD COLUMN     "searchEngine" TEXT,
ADD COLUMN     "searchResultCount" INTEGER;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "borderStyle" TEXT,
ADD COLUMN     "customizationAvailable" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "embellishmentLevel" TEXT,
ADD COLUMN     "embroideryTechniques" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "fabrics" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "isDualTone" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isMulticolour" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isNewArrival" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "metallicAccent" TEXT,
ADD COLUMN     "motifs" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "neckline" TEXT,
ADD COLUMN     "occasions" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "paletteTone" TEXT,
ADD COLUMN     "primaryColorFamily" TEXT,
ADD COLUMN     "primaryColorHex" TEXT,
ADD COLUMN     "primaryShade" TEXT,
ADD COLUMN     "searchPopularityScore" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "secondaryColorHex" TEXT,
ADD COLUMN     "secondaryShade" TEXT,
ADD COLUMN     "silhouette" TEXT,
ADD COLUMN     "sleeveStyle" TEXT,
ADD COLUMN     "styles" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "SearchColorDefinition" (
    "id" TEXT NOT NULL,
    "shadeName" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "colorFamily" TEXT NOT NULL,
    "hexPrimary" TEXT NOT NULL,
    "hexSecondary" TEXT,
    "isDualTone" BOOLEAN NOT NULL DEFAULT false,
    "isMetallic" BOOLEAN NOT NULL DEFAULT false,
    "isMulticolour" BOOLEAN NOT NULL DEFAULT false,
    "paletteTone" TEXT NOT NULL DEFAULT 'Jewel-Tone',
    "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SearchColorDefinition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchSynonymRule" (
    "id" TEXT NOT NULL,
    "groupKey" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "terms" TEXT[],
    "ruleType" TEXT NOT NULL DEFAULT 'EQUIVALENT',
    "boostWeight" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SearchSynonymRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchSyncJob" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 5,
    "nextRetryAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastError" TEXT,
    "targetIndex" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "SearchSyncJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchIndexState" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "aliasName" TEXT NOT NULL DEFAULT 'yashi_products_active',
    "activeIndexName" TEXT,
    "indexedDocCount" INTEGER NOT NULL DEFAULT 0,
    "lastSyncAt" TIMESTAMP(3),
    "lastFullReindexAt" TIMESTAMP(3),
    "lastEngineUsed" TEXT NOT NULL DEFAULT 'postgres_fallback',
    "lastStatus" TEXT NOT NULL DEFAULT 'READY',
    "lastError" TEXT,
    "lastQueryLatencyMs" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SearchIndexState_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SearchColorDefinition_shadeName_key" ON "SearchColorDefinition"("shadeName");

-- CreateIndex
CREATE UNIQUE INDEX "SearchColorDefinition_slug_key" ON "SearchColorDefinition"("slug");

-- CreateIndex
CREATE INDEX "SearchColorDefinition_colorFamily_isActive_displayOrder_idx" ON "SearchColorDefinition"("colorFamily", "isActive", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "SearchSynonymRule_groupKey_key" ON "SearchSynonymRule"("groupKey");

-- CreateIndex
CREATE INDEX "SearchSynonymRule_isActive_ruleType_idx" ON "SearchSynonymRule"("isActive", "ruleType");

-- CreateIndex
CREATE INDEX "SearchSyncJob_status_nextRetryAt_idx" ON "SearchSyncJob"("status", "nextRetryAt");

-- CreateIndex
CREATE INDEX "SearchSyncJob_entityType_entityId_idx" ON "SearchSyncJob"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "SearchSyncJob_createdAt_idx" ON "SearchSyncJob"("createdAt");

-- CreateIndex
CREATE INDEX "AnalyticsEvent_eventType_searchQuery_idx" ON "AnalyticsEvent"("eventType", "searchQuery");

-- CreateIndex
CREATE INDEX "Product_isNewArrival_isActive_idx" ON "Product"("isNewArrival", "isActive");

-- CreateIndex
CREATE INDEX "Product_primaryColorFamily_isActive_isArchived_idx" ON "Product"("primaryColorFamily", "isActive", "isArchived");

-- CreateIndex
CREATE INDEX "Product_primaryShade_idx" ON "Product"("primaryShade");

-- CreateIndex
CREATE INDEX "Product_embellishmentLevel_idx" ON "Product"("embellishmentLevel");

-- Enable pg_trgm for PostgreSQL trigram fallback & create GIN indexes on array/text discovery columns
DO $$
BEGIN
    CREATE EXTENSION IF NOT EXISTS pg_trgm;
EXCEPTION
    WHEN insufficient_privilege THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "Product_fabrics_gin_idx" ON "Product" USING GIN ("fabrics");
CREATE INDEX IF NOT EXISTS "Product_embroidery_gin_idx" ON "Product" USING GIN ("embroideryTechniques");
CREATE INDEX IF NOT EXISTS "Product_occasions_gin_idx" ON "Product" USING GIN ("occasions");
CREATE INDEX IF NOT EXISTS "Product_styles_gin_idx" ON "Product" USING GIN ("styles");
CREATE INDEX IF NOT EXISTS "Product_motifs_gin_idx" ON "Product" USING GIN ("motifs");

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') THEN
        EXECUTE 'CREATE INDEX IF NOT EXISTS "Product_name_trgm_idx" ON "Product" USING GIN ("name" gin_trgm_ops)';
        EXECUTE 'CREATE INDEX IF NOT EXISTS "Product_shortDescription_trgm_idx" ON "Product" USING GIN ("shortDescription" gin_trgm_ops)';
        EXECUTE 'CREATE INDEX IF NOT EXISTS "Product_primaryShade_trgm_idx" ON "Product" USING GIN ("primaryShade" gin_trgm_ops)';
    END IF;
END $$;
