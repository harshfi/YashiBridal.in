# Production Go-Live Checklist

Complete every item below before directing live customer traffic or real Meta WhatsApp marketing campaigns to production.

---

## 1. Database & Schema (Neon PostgreSQL `aws-ap-southeast-1`)
- [ ] Separate **production** Neon project provisioned in `aws-ap-southeast-1` (do not share with dev/test).
- [ ] Dedicated least-privilege DB roles configured (`client_ro_analytics`, `admin_rw`, `worker_rw`).
- [ ] Authoritative Prisma migrations applied once via direct unpooled URL (`DIRECT_DATABASE_URL="..." pnpm db:migrate:deploy`).
- [ ] Production DB confirmed clean of dev seed synthetic contacts/mock campaigns (`pnpm db:seed` NEVER run against prod).
- [ ] First production `SUPER_ADMIN` provisioned via `pnpm admin:create` with 12+ char passphrase.

## 2. AWS Amplify App 1 — Public Storefront (`client/`)
- [ ] Connected to `main` branch with `AMPLIFY_MONOREPO_APP_ROOT=client`.
- [ ] Deployed in `ap-southeast-1` matching Neon region.
- [ ] Server-side & public vars set: `DATABASE_URL` (pooled), `DB_POOL_MAX=3`, `NEXT_PUBLIC_APP_URL`, `CLOUDINARY_CLOUD_NAME`, `REVALIDATION_SECRET`, `ANALYTICS_ENABLED=true`.
- [ ] Confirmed zero admin/Better Auth/WhatsApp/Cloudinary secrets present in Amplify Client app.
- [ ] Custom domains `example.com` -> `www.example.com` (`301` canonical redirect + ACM SSL) verified.
- [ ] `/api/health`, `/sitemap.xml`, `/robots.txt`, category filters, 3D viewer, infinite carousels, and `wa.me` enquiry links verified live.

## 3. AWS Amplify App 2 — Private Admin (`admin/`)
- [ ] Connected to `main` branch with `AMPLIFY_MONOREPO_APP_ROOT=admin`.
- [ ] All admin secrets configured (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `BETTER_AUTH_TRUSTED_ORIGINS`, `STOREFRONT_URL`, `REVALIDATION_SECRET`, `CLOUDINARY_*`, `WHATSAPP_*`, `CRON_SECRET`).
- [ ] `WHATSAPP_SEND_MODE=live` set with verified Meta production Business Portfolio token & Phone Number ID.
- [ ] Custom subdomain `admin.example.com` attached with HTTPS; verified `X-Robots-Tag: noindex, nofollow, noarchive` header present.
- [ ] Better Auth login verified (`HttpOnly`, `Secure` cookies working); unauthenticated `/api/*` requests return `401`.
- [ ] Product creation/update verified to purge Storefront Amplify cache automatically via signed `/api/revalidate`.

## 4. Background Campaign Worker (AWS Lambda ZIP + EventBridge)
- [ ] Built `packages/campaign-worker/dist/lambda.zip` cleanly (`pnpm --filter @repo/campaign-worker build:lambda`).
- [ ] Deployed SAM stack `infrastructure/campaign-worker/template.yaml` in `ap-southeast-1` (zero Docker, `256 MB` ARM64).
- [ ] Wired `CAMPAIGN_WORKER_LAMBDA_NAME` + least-privilege `lambda:InvokeFunction` credentials on Admin Amplify app.
- [ ] Kept EventBridge schedule `DISABLED` when idle so Neon scales to zero cleanly; verified dry-run campaign & authorized test-number send.

## 5. Business Content, Legal & Billing Safety
- [ ] Business WhatsApp enquiry number verified in Admin Settings (country code + digits, e.g. `+919907004089`).
- [ ] Legal review completed on configurable `About` story and `Privacy` notice content.
- [ ] Real store logo, brand photography, and approved Meta templates synced in Admin.
- [ ] AWS Budgets alert created (zero-spend / $5 alert) and Cloudinary 75% usage notification enabled.
- [ ] Tested emergency rollback steps in AWS Amplify Console & Neon PITR restore procedure.
