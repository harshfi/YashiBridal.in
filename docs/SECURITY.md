# Security Architecture

## 1. Application & Credential Isolation
- `client/` and `admin/` are deployed independently. `client/` never receives `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `CLOUDINARY_API_SECRET`, or `BETTER_AUTH_SECRET`, and exposes zero contact/campaign endpoints.
- Server-only packages (`@repo/database`, `@repo/services`, `pg`, `cloudinary`) are isolated via `serverExternalPackages` and never imported by Client Components.
- `WHATSAPP_SEND_MODE=mock` throws an explicit startup/runtime error if `NODE_ENV=production` so live deployments never silently fall back to mock sending.

## 2. Administrator Authentication & RBAC
- Powered by Better Auth + PostgreSQL (`packages/auth`) with `disableSignUp: true` (no public admin registration).
- First and additional administrators are provisioned strictly via `pnpm admin:create`.
- HTTP-only cookies, CSRF protection, minimum 12-character passwords, and rate-limited login (`15 requests / 60s`).
- Server-side authorization (`requireDashboardUser`, `withAdminApiAuth`) verifies both authentication and role (`SUPER_ADMIN`, `CATALOG_MANAGER`, `CAMPAIGN_MANAGER`, `ANALYST`) on every page, Server Action, and API route.

## 3. Webhook & Cache Invalidation Security
- `POST /api/webhooks/whatsapp` reads the raw request body (`req.text()`) and validates `X-Hub-Signature-256` against `WHATSAPP_APP_SECRET` using `crypto.timingSafeEqual`.
- `POST /api/revalidate` validates `x-revalidation-secret` using `crypto.timingSafeEqual`.

## 4. Input & File Safety
- All API payloads are validated with Zod (`@repo/validators`).
- CSV/XLSX imports enforce a 15 MB size limit, 25,000-row ceiling, and sanitize dangerous formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`) on both import and export (`sanitizeCsvCell`).
- Appearance settings validate hex color codes and structured JSON only (no raw HTML/JS injection).
- Both applications ship strict `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, and Content Security Policy headers; `admin/` sets `X-Robots-Tag: noindex, nofollow, noarchive`.

## 5. Security Audit Verification
- Verified `client/.next/static` contains zero server secrets and `admin/.next/static` contains zero Three.js/R3F bundles.
- Production dependency audit (`pnpm audit --audit-level=high`) is wired into GitHub Actions CI.
