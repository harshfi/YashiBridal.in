# Yashi Bridal — WhatsApp-First Product Catalogue & Marketing Platform

A production-ready monorepo consisting of two independent Next.js 16 applications (`client/` and `admin/`), a durable PostgreSQL-backed background campaign worker (`packages/campaign-worker`), and shared TypeScript workspace packages.

- **Storefront (`client/`):** Public product discovery & editorial showcase with progressive Three.js / React Three Fiber 3D viewer, server-side search/filters/pagination, and dynamic `wa.me` **Order on WhatsApp** enquiry generation. Zero carts, checkouts, payments, or customer accounts.
- **Admin & Marketing (`admin/`):** Better Auth RBAC dashboard, product/category/collection management, signed Cloudinary media library, appearance & settings editor, 12,000+ contact directory with CSV/XLSX bulk import, consent/suppression management, Meta WhatsApp Cloud API templates, 5-step bulk campaign wizard, incoming inbox, and webhook analytics.
- **No Docker:** Runs natively with Node.js, pnpm, and direct connections to cloud-hosted or native local PostgreSQL via `DATABASE_URL`.

## Repository Structure

```text
client/                    # Customer storefront (Next.js 16 App Router, port 3000)
admin/                     # Admin & WhatsApp marketing console (Next.js 16, port 3001)
packages/
  ├── types/               # Shared domain enums & DTOs
  ├── config/              # Design tokens, rate card estimates, Zod env validation
  ├── utils/               # Phone E.164 normalization, INR formatting, wa.me builder, CSV sanitizer
  ├── validators/          # Zod input schemas
  ├── database/            # Authoritative Prisma 7 schema, migrations, @prisma/adapter-pg client, seeds
  ├── auth/                # Better Auth server & RBAC permission helpers
  ├── integrations/        # Cloudinary signed uploads, Meta WhatsApp Cloud API + mock, revalidation
  ├── services/            # 13 shared domain business services
  └── campaign-worker/     # Durable FOR UPDATE SKIP LOCKED queue processor & Lambda ZIP target
infrastructure/
  ├── campaign-worker/     # Lambda ZIP build script & SAM template
  └── scheduler/           # EventBridge Scheduler configuration
tests/
  ├── unit/                # Vitest unit tests
  ├── integration/         # Real PostgreSQL integration tests (no Docker)
  ├── e2e/                 # Playwright desktop/mobile & cross-app E2E tests
  └── load/                # 12,600-contact synthetic bulk import & campaign load test
docs/                      # API, Security, Deployment, Performance, WhatsApp Setup, Operations
```

## Quick Start (Native Node.js + pnpm + PostgreSQL)

1. **Prerequisites:** Node.js >= 22, pnpm >= 10, PostgreSQL 16 (cloud-hosted or native local).
2. **Install dependencies & generate Prisma client:**
   ```bash
   pnpm install
   pnpm db:generate
   ```
3. **Configure environment files:**
   - Copy `packages/database/.env.example` to `packages/database/.env` and set `DATABASE_URL` and `TEST_DATABASE_URL`.
   - Copy `client/.env.example` to `client/.env.local`.
   - Copy `admin/.env.example` to `admin/.env.local`.
4. **Apply migrations, seed dev data, and provision first SUPER_ADMIN:**
   ```bash
   pnpm db:migrate
   pnpm db:seed
   pnpm admin:create
   ```
5. **Run applications locally:**
   ```bash
   pnpm dev:client   # http://localhost:3000
   pnpm dev:admin    # http://localhost:3001
   pnpm dev:worker   # Local durable campaign queue worker
   ```

## Root Scripts

- `pnpm build` / `pnpm build:client` / `pnpm build:admin` / `pnpm build:worker`
- `pnpm typecheck` / `pnpm lint` / `pnpm format:check`
- `pnpm test` (unit + PostgreSQL integration tests)
- `pnpm test:load` (12,000+ contact synthetic import & campaign queue benchmark)
- `pnpm test:e2e` (Playwright desktop & mobile cross-app E2E suite)

## Documentation

- [Architecture Overview](./ARCHITECTURE.md)
- [API Reference](./docs/API.md)
- [Security Architecture](./docs/SECURITY.md)
- [Deployment Guide (AWS Amplify & Lambda ZIP)](./docs/DEPLOYMENT.md)
- [Performance & 12K Load Benchmarks](./docs/PERFORMANCE.md)
- [Meta WhatsApp Cloud API Setup](./docs/WHATSAPP_SETUP.md)
- [Campaign Operations & Guardrails](./docs/CAMPAIGN_OPERATIONS.md)
