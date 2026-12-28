# Implementation Tasks

## Phase 1: Monorepo Foundation
- [x] Inspect workspace and verify latest SDKs/documentation
- [x] Create `ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, `TASKS.md`
- [x] Configure root `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.npmrc`, TypeScript & ESLint/Prettier configs (no Docker)
- [x] Scaffold `packages/*` (`types`, `config`, `utils`, `validators`, `database`, `auth`, `integrations`, `services`, `campaign-worker`)
- [x] Scaffold `client/` and `admin/` Next.js 16 applications
- [x] Provision native/cloud PostgreSQL database connections (`DATABASE_URL` & `TEST_DATABASE_URL`) without Docker

## Phase 2: Database Schema & Core Backend
- [x] Author `packages/database/prisma/schema.prisma` and `prisma.config.ts`
- [x] Run initial Prisma migration and generate client
- [x] Implement `seed.ts`, `seed-12k.ts`, and `admin:create` CLI
- [x] Implement `packages/utils`, `packages/validators`, `packages/config`
- [x] Implement `packages/auth` (Better Auth + RBAC)
- [x] Implement `packages/integrations` (Cloudinary + Meta WhatsApp Cloud API + Mock Adapter)
- [x] Implement `packages/services` (13 domain service modules)

## Phase 3 & 8: Customer Storefront & 3D Showcase (`client/`)
- [x] Implement design system tokens, typography, and dynamic StoreSettings loader
- [x] Implement sticky Header, Mobile Drawer, Search, Footer
- [x] Implement Homepage with immediate-LCP Hero + progressive R3F 3D showcase + all editorial sections
- [x] Implement `/products`, `/categories/[slug]`, `/collections/[slug]`, `/search` with server-side filters & pagination
- [x] Implement `/products/[slug]` with gallery zoom, optional 3D viewer, variants, requested qty, `wa.me` Order on WhatsApp, SEO JSON-LD
- [x] Implement `/about`, `/contact`, `/privacy` (with opt-in subscription), `/api/analytics/event`, `/api/subscribe`, `/api/revalidate`, `/api/health`, `sitemap.ts`, `robots.ts`

## Phase 4: Administrative Catalogue & Settings (`admin/`)
- [x] Implement Admin Auth (`/login`), RBAC guards, collapsible sidebar layout
- [x] Implement Dashboard overview (`/`) with real DB metrics & Recharts
- [x] Implement Products, Categories, Collections CRUD + cross-app revalidation triggers
- [x] Implement Cloudinary signed upload & Media Library (`/media`)
- [x] Implement Appearance (`/appearance`), Settings (`/settings`), Audit Logs (`/audit-logs`), Analytics (`/analytics`)

## Phase 5: Contact Management, Consent & Segmentation (`admin/`)
- [x] Implement `/contacts` server-paginated table, E.164 normalization, suppression & consent views, CSV export
- [x] Implement CSV/XLSX bulk import (12,000+ rows) with column mapping, preview, batched writes, error report
- [x] Implement `/segments` reusable dynamic segmentation with server counts

## Phase 6: WhatsApp Integration, Templates, Webhooks & Inbox (`admin/`)
- [x] Implement `/templates` sync, preview, variable mapping, creation
- [x] Implement `/api/webhooks/whatsapp` GET/POST signature verification, deduplication, monotonic status updates, STOP/UNSUBSCRIBE opt-out
- [x] Implement `/messages` incoming conversation inbox & reply composer

## Phase 7: Bulk Campaigns & Durable Queue (`admin/` + `packages/campaign-worker`)
- [x] Implement 5-step campaign wizard (`/campaigns/create`) with audience exclusion summary, India cost estimate, dry-run, test-send
- [x] Implement `/campaigns/[id]` detail view, pause/resume/cancel, recipient table, analytics, CSV export
- [x] Implement `packages/campaign-worker` (`FOR UPDATE SKIP LOCKED`, leases, crash recovery, rate limiting, retries)

## Phase 9 & 10: Testing, Load Testing & Browser Verification
- [x] Write & pass Unit tests (Vitest — 12/12 passing)
- [x] Write & pass Integration tests against PostgreSQL (2/2 suites passing without Docker)
- [x] Execute 12,000-contact import & campaign load tests (`tests/load/` — 12,600 imported, 12,500 enqueued, 2,683 msg/sec mocked throughput)
- [x] Verify production builds (`client`, `admin`, `campaign-worker`) and bundle isolation
- [x] Verify live `client/` and `admin/` in browser (desktop & mobile, WebGL fallback, cross-app updates via Playwright 7/7 passing + visual screenshots)
- [x] Measure Core Web Vitals locally (TTFB 6–10ms, LCP 44–52ms, CLS 0; note: remote Lighthouse CDN scores depend on deployed host)

## Phase 11: Deployment Readiness & Documentation
- [x] Finalize `client/vercel.json`, `admin/vercel.json`, `/api/cron/campaign-worker`, `infrastructure/scheduler/vercel-cron.json`, `.github/workflows/ci.yml` (Vercel + Neon, zero Docker)
- [x] Complete `README.md` and `docs/*` (`API.md`, `SECURITY.md`, `DEPLOYMENT.md`, `PERFORMANCE.md`, `WHATSAPP_SETUP.md`, `CAMPAIGN_OPERATIONS.md`)
- [x] Update `TASKS.md` with verified completion status and produce final engineering report
