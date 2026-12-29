# Security Architecture (Dual AWS Amplify + Neon + Lambda)

## 1. Strict Application & Credential Isolation
- **`client/` and `admin/` run as completely isolated AWS Amplify applications.**
  - `amplify.yml` generates independent `.env.production` bundles per `appRoot`: `client/` NEVER receives `BETTER_AUTH_SECRET`, `CLOUDINARY_API_SECRET`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `CRON_SECRET`, or AWS Lambda credentials.
  - Client exposes zero admin endpoints, contact records, or campaign tables.
- Server-only libraries (`pg`, `cloudinary`, `@prisma/client`, `@prisma/adapter-pg`, `@repo/database`, `@repo/services`) are confined via `serverExternalPackages` and never enter client browser chunks.
- `WHATSAPP_SEND_MODE=mock` throws a hard startup/runtime error whenever `NODE_ENV=production`.

## 2. Administrator Authentication & RBAC
- Powered by Better Auth + PostgreSQL (`packages/auth`) exclusively on `admin/`:
  - Public signup disabled (`disableSignUp: true`); admins provisioned solely via `pnpm admin:create`.
  - Production cookies enforce `HttpOnly`, `SameSite=Lax`, and `Secure` (`HTTPS` only).
  - Explicit `trustedOrigins` enforced across `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, and `BETTER_AUTH_TRUSTED_ORIGINS`.
  - Built-in login rate limiting (`15 req / 60s`) + minimum 12-character passwords + server-side RBAC (`SUPER_ADMIN`, `CATALOG_MANAGER`, `CAMPAIGN_MANAGER`, `ANALYST`) verified on every Server Component, Action, and Route Handler.

## 3. Signed Cross-Platform Cache Invalidation & Webhooks
- **Admin Amplify -> Client Amplify Revalidation (`POST /api/revalidate`):**
  - Requests include `x-revalidation-timestamp` (checked against a strict **5-minute anti-replay window**) and `x-revalidation-signature` (`sha256=HMAC-SHA256(REVALIDATION_SECRET, "${ts}.${rawBody}")`), validated via `crypto.timingSafeEqual`.
- **Meta WhatsApp Webhooks (`POST /api/webhooks/whatsapp`):**
  - Reads raw body (`req.text()`) and validates `X-Hub-Signature-256` against `WHATSAPP_APP_SECRET` using `crypto.timingSafeEqual`, recording deterministic deduplication keys cleanly before ignoring duplicates.

## 4. Database & Cloud IAM Least Privilege
- Maintain dedicated least-privilege Neon PostgreSQL roles in production:
  - `client_ro_analytics`: `SELECT` on catalogue/appearance tables + `INSERT` on `AnalyticsEvent` / `Contact` subscription; zero `DELETE` or campaign/admin user access.
  - `admin_rw`: full scoped access for `admin/` SSR operations (no schema DDL).
  - `worker_rw`: scoped exclusively to campaign queues, recipient consent verification, message attempts, and campaign counters.
  - Migrations run only via controlled `DIRECT_DATABASE_URL` CI/CLI runs.
- **AWS IAM Least Privilege:**
  - `CampaignSchedulerRole` grants strictly `lambda:InvokeFunction` solely for `CampaignWorkerFunction.Arn`.
  - Amplify Admin IAM launch credentials (when enabled) restrict strictly to `lambda:InvokeFunction` on that single campaign worker ARN.

## 5. Headers, CSP & Input Hardening
- Both apps enforce `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and strict CSP (`img-src 'self' https://res.cloudinary.com data: blob:`, `frame-ancestors 'none'`).
- Admin adds `X-Robots-Tag: noindex, nofollow, noarchive` on all routes.
- Zod validation across all endpoints; 15 MB / 25k-row limits and formula-injection sanitization (`=`, `+`, `-`, `@`, `\t`, `\r`) on all CSV/XLSX imports & exports.
- Verified zero secret strings in `client/.next/static` and zero Three.js/R3F bundles in `admin/.next/static`.
