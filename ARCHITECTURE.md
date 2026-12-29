# System Architecture (Dual AWS Amplify + Neon PostgreSQL + AWS Lambda/EventBridge)

## 1. Executive Summary

This platform is a WhatsApp-first product catalogue and bulk marketing platform for an Indian bridal couture business (`Yashi Bridal` configurable via Admin Settings). It is structured as a **pnpm + Turborepo monorepo** with two completely independent Next.js 16 App Router applications (`client/` and `admin/`), a zero-Docker Node.js campaign worker (`packages/campaign-worker`), and shared internal TypeScript packages (`database`, `auth`, `services`, `integrations`, `validators`, `types`, `utils`, `config`).

**Core Business Boundary:**
- The storefront (`client/`) is strictly a product discovery and WhatsApp enquiry storefront (`wa.me/<number>?text=...`). There are zero shopping carts, checkouts, customer accounts, orders, payments, shipping, or stock/inventory quantities anywhere in the schema, API, or UI.
- Bulk WhatsApp marketing (targeting 12,000+ opted-in contacts) runs asynchronously via PostgreSQL durable queues (`FOR UPDATE SKIP LOCKED`) executed by an **AWS Lambda** ZIP function and **Amazon EventBridge Scheduler** calling the **official Meta WhatsApp Cloud API** (with explicit development-only mock mode).

---

## 2. Production Deployment & Regional Architecture

```text
                    +------------------------+
                    |   Customer Browser     |
                    +-----------+------------+
                                | HTTPS (CloudFront India POPs -> example.com / www.example.com)
                                v
                    +------------------------+       wa.me Deep Link
                    | client/ (AWS Amplify)  | -------------------------> Customer WhatsApp
                    | - RSC + Cached ISR     |
                    | - Lazy R3F 3D Viewer   |
                    | - /api/revalidate      | <-- HMAC-SHA256 Signed Revalidation
                    +-----------+------------+            ^
                                |                         |
                                v                         |
                    +------------------------+            |
                    | Shared Workspace Pkgs  |            |
                    +-----------+------------+            |
                                ^                         |
                                |                         |
                    +-----------+------------+            |
                    |  admin/ (AWS Amplify)  | -----------+
                    |  admin.example.com     |
                    |  - Better Auth + RBAC  |
                    |  - Catalogue & Media   | <-- Cloudinary Signed Direct Uploads
                    |  - 12k Contacts/Import |
                    |  - Campaigns & Inbox   |
                    |  - /api/webhooks/wa    | <-- Meta Graph API Webhooks
                    +-----------+------------+
                                |
                                | Async AWS SigV4 Invoke (Event) on Launch
                                v
                    +------------------------+       Pooled (?sslmode=require)
                    | Neon PostgreSQL        | <-----------------------------+
                    | (aws-ap-southeast-1)   |                               |
                    +-----------+------------+                               |
                                ^                                            |
                                | FOR UPDATE SKIP LOCKED                     |
                    +-----------+------------+       Scheduled / Retries     |
                    | AWS Lambda ZIP Worker  | <---- Amazon EventBridge -----+
                    | (Node 22 ARM64, no     |       Scheduler (UTC cron /
                    |  Docker)               |       one-shot triggers)
                    +-----------+------------+
                                | Official Meta Graph API
                                v
                    +------------------------+
                    | Meta WhatsApp Cloud API|
                    +------------------------+
```

### Regional Selection (India Latency Optimization)
- **Neon PostgreSQL:** As verified in official Neon region documentation, Neon does not host compute in `ap-south-1` (Mumbai); its closest supported AWS Asia-Pacific region to India is **Singapore (`aws-ap-southeast-1`)**.
- **AWS Amplify Hosting, AWS Lambda & EventBridge Scheduler:** Deploy both Amplify applications and the Lambda/EventBridge stack in **`ap-southeast-1` (Singapore)** so serverless SSR queries and campaign workers share sub-millisecond/low-single-digit millisecond intra-region hops with Neon PostgreSQL (preventing ~120ms+ cross-region DB RTT penalties), while **AWS CloudFront CDN** caches storefront ISR/static responses directly at **Indian Edge POPs** (Mumbai, Delhi, Bengaluru, Chennai, Hyderabad).

---

## 3. Monorepo & Application Isolation

- **`client/` (Amplify App 1 — `AMPLIFY_MONOREPO_APP_ROOT=client`):**
  - Public storefront rendered with React Server Components, ISR caching (`revalidate = 60..300`), tag invalidation (`revalidateTag`), and dynamic lazy imports for Three.js / React Three Fiber.
  - Receives `CLOUDINARY_CLOUD_NAME`, `REVALIDATION_SECRET`, `NEXT_PUBLIC_APP_URL`, and least-privilege `DATABASE_URL`. Never receives Better Auth, Cloudinary secret, or WhatsApp Cloud API credentials.
- **`admin/` (Amplify App 2 — `AMPLIFY_MONOREPO_APP_ROOT=admin`):**
  - Private administrative application with `X-Robots-Tag: noindex, nofollow, noarchive`.
  - Uses Better Auth + PostgreSQL with `disableSignUp: true`, HTTP-only `Secure` cookies, explicit `trustedOrigins`, and RBAC (`SUPER_ADMIN`, `CATALOG_MANAGER`, `CAMPAIGN_MANAGER`, `ANALYST`).
- **`packages/campaign-worker/` (Zero-Docker AWS Lambda ZIP):**
  - Bundled into `dist/lambda/index.cjs` (`~6.4 MB` raw / `2.0 MB` compressed `dist/lambda.zip`) deployed to Node.js 22 ARM64 Lambda without Docker, VPC overhead, or NAT Gateways.
- **`packages/database/`:**
  - Single authoritative Prisma schema (`schema.prisma`), centralized migrations (`prisma migrate deploy` using `DIRECT_DATABASE_URL`), and serverless `pg.Pool` singleton (`DB_POOL_MAX=3`, `allowExitOnIdle: true`) permitting Neon computes to scale to zero when idle.

---

## 4. Compatibility Notes (Amplify vs Next.js 16.5.3)

1. **Server Runtime Environment Variables:** AWS Amplify Hosting injects console environment variables during builds rather than automatically exposing every secret to SSR Lambdas unless written to `<appRoot>/.env.production`. Root `amplify.yml` writes app-scoped variables cleanly per app during the `build` phase before `pnpm build:client` / `pnpm build:admin`.
2. **On-Demand Revalidation:** Verified supported by AWS Amplify Hosting for Next.js `16.2+` (`revalidateTag(tag, "max")` and `revalidatePath`). Admin mutations call `POST ${STOREFRONT_URL}/api/revalidate` signed with timestamped `HMAC-SHA256` headers + timing-safe verification + retry handling, plus time-based ISR fallbacks (`60s`–`300s`).
3. **`next/server` `after()` Limitation:** Because AWS Lambda SSR runtimes freeze immediately after HTTP responses complete, campaign launches (`POST /api/campaigns/[id]/launch`) invoke the decoupled AWS Lambda worker asynchronously (`InvocationType: Event` via `AWS SigV4`) instead of relying on `after()`, while Lambda self-chains bounded passes until queued recipients drain.
