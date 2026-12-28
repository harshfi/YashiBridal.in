# Implementation Plan

## Objective

Build a complete, production-ready WhatsApp-first product catalogue (`client/`) and administrative marketing platform (`admin/`) with a durable PostgreSQL-backed bulk campaign worker (`packages/campaign-worker`), tested end-to-end including 12,000-contact import and campaign load tests.

## Brand & Development Defaults

- **Default Storefront Identity (fully admin-configurable):** *Yashi Bridal* — Luxury Indian bridal couture, handcrafted lehengas, sarees, and bespoke trousseaus, styled with an editorial warm alabaster (`#FAF8F5`), deep charcoal (`#1C1917`), and burnished antique gold (`#A67C52`) palette, Playfair Display / Cormorant Garamond editorial headings paired with Plus Jakarta Sans UI typography.
- **Currency & Locale:** Indian Rupees (`₹`, stored as integer paise in PostgreSQL), India (`+91` default country code for phone normalization), default campaign display timezone `Asia/Kolkata`.
- **Development WhatsApp Number (dummy/placeholder):** `+919800000000` (clearly marked development default, editable in Admin Store Settings).

## Phased Execution Roadmap

### Phase 1 — Monorepo Foundation
- Initialize root `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.npmrc` (`node-linker=hoisted`), `.gitignore`, `.prettierrc`, `eslint.config.mjs` (no Docker or containers).
- Scaffold workspace packages (`types`, `config`, `utils`, `validators`, `database`, `auth`, `integrations`, `services`, `campaign-worker`).
- Scaffold `client/` (Next.js 16 + Tailwind v4 + R3F v9 + Motion) and `admin/` (Next.js 16 + Tailwind v4 + TanStack Table/Virtual + Recharts + RHF).
- Connect directly to PostgreSQL (cloud-hosted or native local `postgresql@16`) via `DATABASE_URL` and `TEST_DATABASE_URL`.

### Phase 2 — Database Schema & Core Backend
- Write authoritative `packages/database/prisma/schema.prisma` covering Better Auth, Catalogue (`Product`, `Variant`, `Category`, `Collection`, `ProductCollection`, `ProductImage`, `ProductModel`), Contacts & Consent (`Contact`, `ContactTag`, `ContactTagAssignment`, `ContactSegment`, `ConsentEvent`, `ContactImport`, `SuppressionEntry`), WhatsApp Marketing (`WhatsAppTemplate`, `Campaign`, `CampaignRecipient`, `MessageAttempt`, `WebhookEvent`, `Conversation`, `Message`), and Platform (`StoreSettings`, `HomepageSection`, `AnalyticsEvent`, `DailyAnalyticsAggregate`, `AdminAuditLog`).
- Exclude all transactional e-commerce tables (`Cart`, `Order`, `Inventory`, `Payment`, `Shipping`).
- Create `prisma.config.ts`, run initial migration, build comprehensive `seed.ts` + `seed-12k.ts` + `create-admin.ts`.
- Implement shared validators, utilities (E.164 normalization, INR formatting, `wa.me` link generator, CSV/XLSX formula-safe sanitizer), integrations (Cloudinary signed upload + Meta WhatsApp Cloud API + mock adapter), Better Auth setup with RBAC, and all shared business services.

### Phase 3 & Phase 8 — Customer Storefront & Premium 3D Experience (`client/`)
- Centralized design system & Tailwind theme tokens driven by server-fetched `StoreSettings`.
- Sticky editorial navigation (no cart/account icons), announcement bar, mobile drawer, search overlay.
- Server-rendered immersive hero with immediate LCP text/image + progressive dynamically-imported R3F 3D showcase (procedural luxury drape/ring/medallion or product `.glb` viewer when model URL is assigned) with IntersectionObserver pause, DPR cap, `prefers-reduced-motion` support, and static WebGL-free fallback.
- Homepage sections: Hero, Featured Collections, Shop by Category, Featured Products, New Arrivals, Product Spotlight (with interactive 3D viewer / layered depth fallback), Editorial Brand Story, WhatsApp Concierge CTA, Footer.
- Catalogue (`/products`), Category (`/categories/[slug]`), Collection (`/collections/[slug]`), Search (`/search`) with server-side filtering, sorting, pagination, URL-synchronized query params, and mobile filter drawer.
- Product Details (`/products/[slug]`): high-res gallery + zoom, optional 3D viewer tab, variant selector (price override, attributes, NO stock counts), requested quantity selector, dynamic **Order on WhatsApp** button (`wa.me`) with clear disclaimer, Ask a Question button, specs, related products, recently viewed (`localStorage`), non-blocking analytics beacon (`/api/analytics/event`), SEO metadata + JSON-LD.
- About (`/about`), Contact (`/contact`), Privacy (`/privacy` with optional explicit WhatsApp marketing opt-in form `/api/subscribe`), `/api/revalidate`, `/api/health`, `sitemap.ts`, `robots.ts`.

### Phase 4, 5, 6, 7 — Administrative Application (`admin/`) & Durable Campaign Worker
- Auth (`/login`) with Better Auth, rate limiting, noindex directives, RBAC guards on all pages/routes.
- Dashboard overview (`/`) with real database KPIs and Recharts visualizations.
- Catalogue CRUD (`/products`, `/categories`, `/collections`), Cloudinary signed direct upload + Media Library (`/media`), Website Appearance (`/appearance`), Settings (`/settings`), Audit Logs (`/audit-logs`). Every storefront-affecting mutation triggers cross-app `POST /api/revalidate`.
- Contacts (`/contacts`) with server-side pagination/search/filtering, E.164 validation, CSV/XLSX bulk import (supporting 12,000+ rows with column mapping, preview, batched upsert, error CSV download, never overwriting opt-outs), Consent tracking, Suppression list, CSV export.
- Segments (`/segments`) with dynamic filter rules and server-side count evaluation.
- WhatsApp Templates (`/templates`) with Meta sync, WhatsApp preview mockup, variable mapping, and submission where supported.
- Campaigns (`/campaigns`, `/campaigns/create`, `/campaigns/[id]`): 5-step wizard (Info, Audience with live exclusion breakdown, Personalization + variable mapping, Scheduling in `Asia/Kolkata` stored UTC, Review + India INR cost estimate + budget guardrails + test-send + dry-run + explicit launch confirmation), pause/resume/cancel, live progress & Recharts analytics, paginated recipient statuses, CSV export.
- Incoming Messages Inbox (`/messages`) with conversation search, 24h customer-service window indicator, template fallback, and automatic `STOP`/`UNSUBSCRIBE` opt-out processing.
- Webhook endpoint (`/api/webhooks/whatsapp`) GET verification + POST HMAC-SHA256 verification + idempotent event processing.
- Background Worker (`packages/campaign-worker`): CLI runner (`pnpm dev:worker`) + Vercel Cron route (`/api/cron/campaign-worker`) & Next.js `after()` launch trigger, `FOR UPDATE SKIP LOCKED` lease claiming, crash recovery, rate-limit backoff, and retry scheduling.

### Phase 9, 10, 11 — Verification, Load Testing & Deployment Readiness
- Unit tests (Vitest), integration tests (real PostgreSQL), 12,000-contact load test suite (`tests/load/`).
- Production builds for `client/`, `admin/`, and `campaign-worker` (verifying bundle isolation: no Three.js in `admin/`, no secrets/admin code in `client/`).
- Live browser verification via Playwright / browser subagent across desktop (`1440px`) and mobile (`375px`/`390px`), including WebGL-disabled & reduced-motion checks and cross-app admin->client propagation.
- Lighthouse / Core Web Vitals checks.
- Complete documentation (`README.md`, `docs/*`), `client/vercel.json`, `admin/vercel.json`, `infrastructure/scheduler/`, `.github/workflows/ci.yml`, and final engineering report.
