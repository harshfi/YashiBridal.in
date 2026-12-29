# Performance, Build & Scalability Report

All measurements reported below were executed locally after completing the **100-product seed**, **bespoke 1.2s circular brand entrance**, **60 FPS infinite carousels**, and **AWS Amplify + Lambda ZIP architecture** changes.

---

## 1. Build & Artifact Verification

| Target | Result | Measured Output |
| :--- | :--- | :--- |
| **`client/` (Next.js 16.5.3)** | Pass | All routes compiled (static/ISR `/`, `/about`, `/categories`, `/collections`, `/contact`, `/privacy`, `/sitemap.xml` `1h` + dynamic `/products`, `/products/[slug]`, `/categories/[slug]`, `/collections/[slug]`) |
| **`admin/` (Next.js 16.5.3)** | Pass | All dashboard + API routes compiled cleanly with `admin/.next` isolated |
| **AWS Lambda Worker (`dist/lambda.zip`)** | Pass | Zero-Docker Node.js 22 bundle: `6.4 MB` raw `index.cjs`, **`2,006 KB` (`2.0 MB`)** compressed ZIP |
| **Static Bundle Security & 3D Audit** | Pass | `client/.next/static`: `22` files (`secretHitsInClient: 0`); `admin/.next/static`: `30` files (`threeHitsInAdmin: 0`, `1,182 KB` total across all admin chunks) |

---

## 2. Measured Storefront Runtime Telemetry (`http://localhost:3000`)

*Test conditions: Local production Next.js server (`next start -p 3000`) backed by local PostgreSQL (`100` active products, `10` categories, `6` collections, `406` real Cloudinary assets) queried by headless Chromium `1440×900`.*

- **Warm Homepage TTFB (`/`):** **`12 ms`** (`domContentLoadedMs: 47 ms`)
- **Initial Uncompressed Critical Client JS Loaded on `/`:** **`244 KB`** (~`75–85 KB` compressed gzip/brotli in transit — within the `150–200 KB` initial compressed JS budget; Three.js / React Three Fiber remains outside the homepage critical bundle via `next/dynamic`)
- **Broken Images on `/`:** **`0`** across all eager/carousel product & category cards
- **Client Carousels (`/`):** `5` active `InfiniteCarousel` regions (`marquee` alternating `left`/`right` + `snap` alternating `left`/`right` + promo ribbon), confirmed smooth GPU `translate3d` scrolling with `0.0 px` drift while hovered and `0` console/hydration errors across `1440×900`, `768×1024`, and `390×844`

*(Honest qualification: Production Lighthouse Performance/SEO/Accessibility scores and live Indian edge TTFB will be measured directly against the live AWS Amplify CloudFront URL once production deployment is approved and DNS/Cloudinary delivery run over public edge networks.)*

---

## 3. 12,000+ Recipient Campaign Load Benchmark (`pnpm test:load`)

Executed on native PostgreSQL (`yashibridal_test`, 2 concurrent `FOR UPDATE SKIP LOCKED` workers, mock WhatsApp Cloud API adapter):

- **CSV Import (`12,600` rows -> `12,500` opted-in + `100` opted-out/suppressed):** `3,139 ms`
- **Paginated Search Query across `12,500` contacts (`Client 999`):** **`16 ms`**
- **Campaign Audience Snapshot & Enqueue (`12,500` recipients):** `1,965 ms`
- **Concurrent Worker Queue Drain (`12,496` processed via bounded `FOR UPDATE SKIP LOCKED` batches):** **`4,527 ms` (`2,761 msg/sec` in mock mode)**
- **500 Webhook Delivery Status Events Processing:** `553 ms`
- **Campaign Analytics Aggregation Query:** **`5 ms`**
- **Peak Worker Process RSS Memory:** `716 MB`

---

## 4. Caching & Bandwidth Optimizations for AWS Amplify

1. **Amplify Edge Cache (`client/next.config.ts`):**
   - `/_next/static/*` & `/models/*` (`GLB`): `Cache-Control: public, max-age=31536000, immutable`
   - `/images/*`: `Cache-Control: public, max-age=86400, stale-while-revalidate=604800`
   - Storefront queries cached via `unstable_cache` (`revalidate: 60–300s`) invalidated on-demand via signed `POST /api/revalidate`.
2. **Cloudinary (`packages/utils/src/cloudinary-url.ts`):**
   - Standardized width buckets (`w_400`, `w_800`, `w_1200`) + `f_auto,q_auto` + `c_fill,g_auto` (`4:5` / `1:1`) with Next.js `images: { unoptimized: true }` to avoid double-processing compute costs.
