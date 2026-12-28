# System Architecture

## 1. Executive Summary

This platform is a production-ready, WhatsApp-first product catalogue and marketing system built for a single Indian retail/bridal business (`Yashi Bridal` as the configurable development default). It is architected as a **pnpm + Turborepo monorepo** containing two completely independent Next.js 16 App Router applications (`client/` and `admin/`), a standalone background worker (`packages/campaign-worker`), and shared internal TypeScript packages (`database`, `auth`, `services`, `integrations`, `validators`, `types`, `utils`, `config`).

**Core Business Boundary:**
- The storefront (`client/`) is a **product discovery and WhatsApp enquiry platform**, NOT a transactional e-commerce store. There are no shopping carts, checkouts, customer accounts, orders, payments, shipping, or inventory/stock quantities.
- Customers browse, filter, inspect variants/3D showcases, choose a requested quantity, and click **Order on WhatsApp**, which opens a properly URL-encoded `https://wa.me/<number>?text=...` link directly with the business.
- Bulk promotional outreach (12,000+ eligible contacts) runs asynchronously via a **PostgreSQL-backed durable queue** (`FOR UPDATE SKIP LOCKED`) and the **official Meta WhatsApp Cloud API** (with explicit development-only mock mode).

---

## 2. Repository Inspection & Architectural Decisions

1. **Greenfield Repository:** `/Users/sapnilbiswas/YashiBridal` started empty with no prior HLD/LLD documents or legacy code.
2. **SDK & Toolchain Verification (Dec 2026):**
   - **Next.js `16.5.3` + React `19.3.1`:** App Router with React Server Components by default, ISR/tag-based revalidation (`revalidateTag`), and dynamic imports for progressive 3D enhancement.
   - **Prisma `7.10.1` + `@prisma/adapter-pg`:** Uses `prisma.config.ts` and `PrismaPg` with `pg.Pool` so both serverless Next.js deployments and the standalone campaign worker share one authoritative schema and migration history without connection exhaustion.
   - **Better Auth `1.7.32`:** Configured exclusively in `admin/` via `packages/auth` using `prismaAdapter(prisma, { provider: "postgresql" })`, HTTP-only cookies, CSRF protection, role-based permissions (`SUPER_ADMIN`, `CATALOG_MANAGER`, `CAMPAIGN_MANAGER`, `ANALYST`), and no public signup.
   - **React Three Fiber `9.8.2` + Drei `10.7.9` + Three.js `0.188.0`:** React 19 compatible, dynamically imported exclusively in `client/` with IntersectionObserver visibility pausing, DPR capping, `prefers-reduced-motion` awareness, and WebGL/static-image fallbacks. Never bundled in `admin/`.
   - **Meta WhatsApp Cloud API (Graph API `v24.0` configurable):** Uses official per-message billing assumptions, Business Portfolio-level messaging limits, HMAC-SHA256 webhook signature verification (`X-Hub-Signature-256`) with raw body and `crypto.timingSafeEqual`, and strict opt-in/suppression enforcement.
   - **AWS Amplify Hosting + Cloud PostgreSQL:** Configured via root `.npmrc` (`node-linker=hoisted`) and `amplify.yml` for independent `client/` and `admin/` monorepo deployments. Because `@aws-amplifygen3/db-js` / `createDatabaseConnector()` is not compatible with standard Prisma ORM and transaction-level `FOR UPDATE SKIP LOCKED` queue claiming, the platform uses standard cloud-hosted PostgreSQL (`DATABASE_URL`) via `@prisma/adapter-pg` (compatible with AWS RDS, Neon, Supabase, or native local PostgreSQL). No Docker or containerization is used anywhere in development, testing, or deployment; the campaign worker packages as a standard Node.js ZIP bundle for AWS Lambda.

---

## 3. High-Level Component Architecture

```text
                    +------------------------+
                    |   Customer Browser     |
                    +-----------+------------+
                                | HTTPS
                                v
                    +------------------------+       wa.me Deep Link
                    |   client/ (Next.js)    | -------------------------> Customer WhatsApp
                    |  www.example.com       |
                    |  - RSC + Cached Pages  |
                    |  - R3F 3D Showcase     |
                    |  - /api/revalidate     | <-- Server-to-Server Secret
                    +-----------+------------+            |
                                |                         |
                                v                         |
                    +------------------------+            |
                    |  Shared Workspace      |            |
                    |  Packages              |            |
                    |  (services, validators,|            |
                    |   utils, types, config)|            |
                    +-----------+------------+            |
                                ^                         |
                                |                         |
                    +-----------+------------+            |
                    |   admin/ (Next.js)     | -----------+
                    |  admin.example.com     |
                    |  - Better Auth + RBAC  |
                    |  - Catalogue & Media   |
                    |  - Contacts & Segments |
                    |  - Campaigns & Inbox   |
                    |  - /api/webhooks/wa    | <-- Meta Graph API Webhooks
                    +-----------+------------+
                                |
                                v
                    +------------------------+
                    |  PostgreSQL (Prisma 7) |
                    |  - Catalogue & Media   |
                    |  - Contacts & Consent  |
                    |  - Durable Job Queue   |
                    |  - Analytics & Audits  |
                    +-----------+------------+
                                ^
                                | FOR UPDATE SKIP LOCKED (Batched Leases)
                    +-----------+------------+
                    | packages/campaign-     |
                    | worker (Lambda / CLI)  |
                    +-----------+------------+
                                | Official Graph API (or Dev Mock Adapter)
                                v
                    +------------------------+
                    | Meta WhatsApp Cloud API|
                    +------------------------+
```

---

## 4. Workspace & Dependency Graph

```text
packages/types        (pure TypeScript domain types & enums)
packages/config       (design tokens, env schemas, defaults, India rate card estimates)
packages/utils        (phone E.164 normalization, INR paise formatting, wa.me builder, CSV sanitizer)
packages/validators   (Zod schemas -> depends on utils, types)
packages/database     (Prisma 7 schema, migrations, @prisma/adapter-pg client singleton, seed)
packages/auth         (Better Auth server instance & RBAC helpers -> depends on database)
packages/integrations (Cloudinary signed URLs, Meta WhatsApp Cloud API + Mock Adapter -> depends on config, utils)
packages/services     (Business services: product, category, collection, media, contact, consent, segment, campaign, template, message, analytics, settings, audit -> depends on database, validators, integrations, utils)
packages/campaign-worker (Durable queue consumer, lease manager, rate limiter, retry classifier, scheduler -> depends on database, integrations, services)

client/               -> depends on services, validators, utils, types, config (NEVER database-private contact/admin services or integrations secrets)
admin/                -> depends on auth, services, integrations, validators, utils, types, config
```

Strict isolation rules:
- Zero circular dependencies.
- `client/` and `admin/` NEVER import from each other.
- `client/` NEVER receives `WHATSAPP_ACCESS_TOKEN`, `CLOUDINARY_API_SECRET`, `BETTER_AUTH_SECRET`, or contact/campaign data.

---

## 5. Durable Campaign Queue & 12,000+ Recipient Processing

1. **Snapshot & Enqueue:** When an administrator launches a campaign, `campaign.service.ts` validates the approved template, resolves the audience server-side, deduplicates by normalized E.164 phone number, filters out `OPTED_OUT`, `UNKNOWN`, and `suppressed` contacts, and inserts `CampaignRecipient` rows in bounded chunks (1,000 rows per `createMany` batch) with unique `(campaignId, contactId)`.
2. **Atomic Batch Claiming:** `packages/campaign-worker` claims up to `CAMPAIGN_BATCH_SIZE` (default 100) rows inside a short PostgreSQL transaction using `SELECT id FROM campaign_recipients WHERE ... FOR UPDATE SKIP LOCKED`, immediately transitioning them to `PROCESSING` with a `workerId` and `leaseExpiresAt`. Locks are released BEFORE any HTTP call to Meta.
3. **Pre-Send Safety Gate:** Before calling Meta, the worker re-checks the campaign status (`RUNNING`) and contact eligibility (`consentStatus === 'OPTED_IN' && !isSuppressed`). If a contact opted out via webhook `STOP`/`UNSUBSCRIBE` mid-campaign, the recipient is immediately marked `SKIPPED`.
4. **Concurrency, Rate Limits & Retries:** Bounded worker concurrency (`p-limit`-style semaphore), token-bucket/delay pacing, exponential backoff with jitter for transient 429/5xx errors, permanent failure classification for 131026/invalid-template/blocked errors, and ambiguous timeout handling (`UNKNOWN` status instead of blind duplicate sends).
5. **Crash Recovery:** Any `PROCESSING` row whose `leaseExpiresAt < NOW()` is reclaimed back to `RETRY_SCHEDULED` or `FAILED` (if `attemptCount >= maxAttempts`).
6. **Idempotent Webhooks:** `POST /api/webhooks/whatsapp` verifies `X-Hub-Signature-256` against the raw request body, persists a `WebhookEvent` with a deterministic deduplication key, acknowledges HTTP 200 promptly, and enforces monotonic status transitions (`SUBMITTED` -> `SENT` -> `DELIVERED` -> `READ`) so out-of-order webhooks never regress state.

---

## 6. Security & Privacy Architecture

- **Admin Auth:** Better Auth session cookies (`HttpOnly`, `SameSite=Lax`, `Secure` in prod), rate-limited login endpoint, RBAC enforcement on every Server Component, Server Action, and Route Handler. No public admin registration; first admin provisioned via `pnpm admin:create`.
- **XSS / Formula Injection Prevention:** All CSV/XLSX imports neutralize leading `=`, `+`, `-`, `@`, `\t`, `\r` characters on export; appearance settings validate hex colors and structured JSON only (no raw HTML/JS injection).
- **Cross-App Cache Invalidation:** `admin/` calls `POST ${STOREFRONT_URL}/api/revalidate` signed with `x-revalidation-secret` header matching `REVALIDATION_SECRET` (timing-safe compare), triggering Next.js `revalidateTag` and `revalidatePath`.
- **Mock Safety:** `WHATSAPP_SEND_MODE=mock` is explicitly blocked from silently running when `NODE_ENV=production` unless explicitly allowed for non-live staging via an explicit flag, and every mock response/preview is clearly badged as simulated.
