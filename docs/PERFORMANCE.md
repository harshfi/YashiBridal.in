# Performance & 12,000-Contact Load Test Report

## 1. Bundle & Dependency Isolation (Measured)
- `client/.next/static` total size: **2.1 MB** (includes dynamically imported Three.js/R3F chunk loaded only when 3D view enters the viewport).
- `admin/.next/static` total size: **1.3 MB**.
- Verified **0 occurrences** of `@react-three` / `THREE.WebGLRenderer` in `admin/.next/static`.
- Verified **0 occurrences** of `WHATSAPP_ACCESS_TOKEN`, `CLOUDINARY_API_SECRET`, or `BETTER_AUTH_SECRET` in `client/.next/static`.
- Genuine `.glb` asset (`client/public/models/bridal-medallion.glb`): **8,652 bytes (~8.6 KB)**.

## 2. Lighthouse & Core Web Vitals (Measured Locally)
Measured against production `next start` (`client/` on `http://localhost:3002`, local PostgreSQL 16):
- **Lighthouse (Mobile Throttled Simulation via headless Chromium):**
  - **Performance:** **100** (LCP: **1.1 s**, FCP: **0.9 s**, CLS: **0**, TBT: **0 ms**, Speed Index: **1.7 s**)
  - **Best Practices:** **96**
  - **SEO:** **100**
  - **Accessibility:** **92** (Two Lighthouse findings noted for follow-up polish: `color-contrast` on subtle `#78716C` muted text / `#A67C52` eyebrow labels, and `link-name` on the mobile header WhatsApp icon link when `hidden sm:inline` collapses its text label.)
- **Playwright Desktop Navigation Vitals (`1440×900`):**
  - **Homepage (`/`):** TTFB **6 ms**, FCP **52 ms**, LCP **52 ms**, CLS **0**.
  - **Product Details (`/products/maharani-crimson-zardozi-lehenga`):** TTFB **10 ms**, FCP **44 ms**, LCP **44 ms**, CLS **0**.
- **3D Progressive Enhancement:**
  - Hero copy, CTA, and LCP SVG/image render immediately via SSR without waiting for WebGL.
  - `ThreeProductCanvas` is dynamically imported (`ssr: false`), pauses `frameloop` via `IntersectionObserver` when scrolled out of view or when `document.hidden === true`, caps DPR at `[1, 1.75]`, honors `prefers-reduced-motion`, and degrades to static imagery when WebGL is disabled.

*(Note: Production CDN TTFB and public Lighthouse scores depend on Amplify Edge/CDN network latency and real Cloudinary photography sizes.)*

## 3. 12,000-Contact Load Test Results (Measured Against PostgreSQL 16)
Executed via `pnpm test:load` (`tests/load/run-12k-load.ts`) with mocked Meta Cloud API adapter and 2 concurrent workers (`batchSize: 250`, `concurrency: 15`):

| Operation | Measured Result |
|---|---|
| Bulk Import (`12,600` rows: E.164 normalization + deduplication + tag assignment) | **3,291 ms** |
| Server-Side Paginated Contact Search (over 12,600 records) | **16 ms** |
| Campaign Audience Snapshot & Batch Enqueue (`12,500` eligible, 100 opted-out excluded) | **2,060 ms** |
| Concurrent Queue Processing (`FOR UPDATE SKIP LOCKED`, 2 workers, mocked provider) | **4,659 ms** (**2,683 msg/sec**) |
| Webhook Status Batch Processing (500 delivery receipts) | **533 ms** |
| Campaign Analytics Aggregation Query | **4 ms** |
| Worker Process Peak RSS | **1,029 MB** (includes in-process 12.6k CSV array allocation during setup) |

**Caveat:** Mocked worker throughput (2,683 msg/sec) measures PostgreSQL queue & worker efficiency only. Real Meta Cloud API delivery rate is governed by your Business Portfolio daily messaging tier (250 -> 2,000 -> 10,000 -> 100,000+) and phone number MPS throughput limits.
