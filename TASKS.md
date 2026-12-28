# Implementation Tasks

## Phase 1: Monorepo Foundation
- [x] Inspect workspace and verify latest SDKs/documentation
- [x] Create `ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, `TASKS.md`
- [ ] Configure root `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.npmrc`, TypeScript & ESLint/Prettier configs (no Docker)
- [ ] Scaffold `packages/*` (`types`, `config`, `utils`, `validators`, `database`, `auth`, `integrations`, `services`, `campaign-worker`)
- [ ] Scaffold `client/` and `admin/` Next.js 16 applications
- [ ] Provision native/cloud PostgreSQL database connections (`DATABASE_URL` & `TEST_DATABASE_URL`) without Docker

## Phase 2: Database Schema & Core Backend
- [ ] Author `packages/database/prisma/schema.prisma` and `prisma.config.ts`
- [ ] Run initial Prisma migration and generate client
- [ ] Implement `seed.ts`, `seed-12k.ts`, and `admin:create` CLI
- [ ] Implement `packages/utils`, `packages/validators`, `packages/config`
- [ ] Implement `packages/auth` (Better Auth + RBAC)
- [ ] Implement `packages/integrations` (Cloudinary + Meta WhatsApp Cloud API + Mock Adapter)
- [ ] Implement `packages/services` (13 domain service modules)

## Phase 3 & 8: Customer Storefront & 3D Showcase (`client/`)
- [ ] Implement design system tokens, typography, and dynamic StoreSettings loader
- [ ] Implement sticky Header, Mobile Drawer, Search, Footer
- [ ] Implement Homepage with immediate-LCP Hero + progressive R3F 3D showcase + all editorial sections
- [ ] Implement `/products`, `/categories/[slug]`, `/collections/[slug]`, `/search` with server-side filters & pagination
- [ ] Implement `/products/[slug]` with gallery zoom, optional 3D viewer, variants, requested qty, `wa.me` Order on WhatsApp, SEO JSON-LD
- [ ] Implement `/about`, `/contact`, `/privacy` (with opt-in subscription), `/api/analytics/event`, `/api/subscribe`, `/api/revalidate`, `/api/health`, `sitemap.ts`, `robots.ts`

## Phase 4: Administrative Catalogue & Settings (`admin/`)
- [ ] Implement Admin Auth (`/login`), RBAC guards, collapsible sidebar layout
- [ ] Implement Dashboard overview (`/`) with real DB metrics & Recharts
- [ ] Implement Products, Categories, Collections CRUD + cross-app revalidation triggers
- [ ] Implement Cloudinary signed upload & Media Library (`/media`)
- [ ] Implement Appearance (`/appearance`), Settings (`/settings`), Audit Logs (`/audit-logs`), Analytics (`/analytics`)

## Phase 5: Contact Management, Consent & Segmentation (`admin/`)
- [ ] Implement `/contacts` server-paginated table, E.164 normalization, suppression & consent views, CSV export
- [ ] Implement CSV/XLSX bulk import (12,000+ rows) with column mapping, preview, batched writes, error report
- [ ] Implement `/segments` reusable dynamic segmentation with server counts

## Phase 6: WhatsApp Integration, Templates, Webhooks & Inbox (`admin/`)
- [ ] Implement `/templates` sync, preview, variable mapping, creation
- [ ] Implement `/api/webhooks/whatsapp` GET/POST signature verification, deduplication, monotonic status updates, STOP/UNSUBSCRIBE opt-out
- [ ] Implement `/messages` incoming conversation inbox & reply composer

## Phase 7: Bulk Campaigns & Durable Queue (`admin/` + `packages/campaign-worker`)
- [ ] Implement 5-step campaign wizard (`/campaigns/create`) with audience exclusion summary, India cost estimate, dry-run, test-send
- [ ] Implement `/campaigns/[id]` detail view, pause/resume/cancel, recipient table, analytics, CSV export
- [ ] Implement `packages/campaign-worker` (`FOR UPDATE SKIP LOCKED`, leases, crash recovery, rate limiting, retries)

## Phase 9 & 10: Testing, Load Testing & Browser Verification
- [ ] Write & pass Unit tests (Vitest)
- [ ] Write & pass Integration tests against PostgreSQL
- [ ] Execute 12,000-contact import & campaign load tests (`tests/load/`)
- [ ] Verify production builds (`client`, `admin`, `campaign-worker`) and bundle isolation
- [ ] Verify live `client/` and `admin/` in browser (desktop & mobile, WebGL fallback, cross-app updates)
- [ ] Measure Lighthouse & Core Web Vitals

## Phase 11: Deployment Readiness & Documentation
- [ ] Finalize `amplify.yml`, `infrastructure/campaign-worker`, `infrastructure/scheduler`, `.github/workflows/ci.yml`
- [ ] Complete `README.md` and `docs/*` (`API.md`, `SECURITY.md`, `DEPLOYMENT.md`, `PERFORMANCE.md`, `WHATSAPP_SETUP.md`, `CAMPAIGN_OPERATIONS.md`)
- [ ] Update `TASKS.md` with verified completion status and produce final engineering report
