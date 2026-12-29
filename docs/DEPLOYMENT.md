# Deployment, Migrations & Rollback Operations Guide

Complete operational runbook for deploying and maintaining **Client (`client/` on AWS Amplify)**, **Admin (`admin/` on AWS Amplify)**, **Neon PostgreSQL**, and **Campaign Worker (`packages/campaign-worker` on AWS Lambda + EventBridge)**. No Docker or containers are used anywhere.

---

## 1. Centralized Database Migrations

**Rule:** Never allow Amplify client or admin build pipelines to run concurrent automatic migrations during builds. Run schema migrations **explicitly and serially** from CI (`deploy-admin.yml`) or an authorized operator shell using Neon's **direct unpooled URL** (`DIRECT_DATABASE_URL`):

```bash
export NEON_DIRECT_URL="postgresql://neondb_owner:<pw>@ep-...ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
DATABASE_URL="$NEON_DIRECT_URL" DIRECT_DATABASE_URL="$NEON_DIRECT_URL" pnpm db:migrate:deploy
```

### First-Time Administrator Provisioning
```bash
DATABASE_URL="$NEON_DIRECT_URL" \
ADMIN_EMAIL="owner@yashibridal.in" \
ADMIN_PASSWORD="<12+ character strong password>" \
ADMIN_NAME="Yashi Bridal Owner" \
pnpm admin:create
```

**Important:** Never execute `pnpm db:seed` against the production database (`seed.ts` enforces a hostname guard blocking non-local hosts by default).

---

## 2. Independent GitHub CI/CD Pipelines

- **`.github/workflows/ci.yml`** (every PR & `main` push):
  - Installs native PostgreSQL 16 (no Docker), applies migrations on CI test DB, runs `pnpm lint`, `pnpm typecheck`, `pnpm test` (unit + DB integration), builds `client`, `admin`, `campaign-worker`, and runs high-severity `pnpm audit`.
- **`.github/workflows/deploy-client.yml`** (changes to `client/**` or shared client packages):
  - Validates `@repo/client` lint, typecheck, client/route unit tests, builds `client`, and triggers `AMPLIFY_CLIENT_DEPLOY_WEBHOOK` when `vars.ENABLE_AWS_DEPLOY == 'true'`.
- **`.github/workflows/deploy-admin.yml`** (changes to `admin/**`, `amplify.yml`, `packages/**`, `infrastructure/**`):
  - Validates `@repo/admin` and `@repo/campaign-worker` checks + builds `admin` + builds `packages/campaign-worker/dist/lambda.zip` + runs controlled `pnpm db:migrate:deploy` + triggers `AMPLIFY_ADMIN_DEPLOY_WEBHOOK` when enabled.

*(Amplify Hosting also supports native selective monorepo build detection automatically when `AMPLIFY_MONOREPO_APP_ROOT` is configured on both Amplify apps.)*

---

## 3. Cross-App Cache Invalidation Flow (Amplify -> Amplify)

1. Administrator creates/updates/archives a Product, Category, Collection, or StoreSettings row in `admin/`.
2. Changes commit to Neon PostgreSQL.
3. `@repo/services` calls `triggerStorefrontRevalidation()` (`packages/integrations/src/revalidation.ts`), sending `POST ${STOREFRONT_URL}/api/revalidate` with:
   - `x-revalidation-timestamp`: current Unix ms
   - `x-revalidation-signature`: `sha256=<HMAC-SHA256(REVALIDATION_SECRET, "${timestamp}.${rawBody}")>`
   - Up to **3 retry attempts** with exponential backoff (`150ms`, `300ms`).
4. Storefront `client/src/app/api/revalidate/route.ts` rejects stale (`>5 min`) timestamps or invalid HMAC signatures (`401`), executes Next.js `revalidateTag(tag, "max")` and `revalidatePath(path)`, and time-based ISR (`60s`–`300s`) provides a bounded safety fallback.

---

## 4. Campaign Execution (12,000+ Recipients) Without Timeouts

1. Admin clicks **Launch Campaign** -> `POST /api/campaigns/[id]/launch` snapshots eligible opted-in contacts in bounded batches (1,000 rows) inside Neon PostgreSQL.
2. Instead of relying on `next/server`'s `after()` (unreliable on Amplify SSR Lambdas), Admin fires an asynchronous AWS SigV4 `InvocationType: Event` request to `CampaignWorkerFunction` (`<50ms` HTTP response).
3. `packages/campaign-worker/src/lambda.ts` processes up to `15 × 100 = 1,500` recipients per invocation via `FOR UPDATE SKIP LOCKED` + bounded concurrency (`5`), releases locks prior to Meta Graph API calls, and **asynchronously self-chains** the next pass until `remainingQueued === 0`.
4. **Amazon EventBridge Scheduler** (`SchedulerState: ENABLED` when campaigns are scheduled, `DISABLED` at rest) handles due `SCHEDULED` campaigns, expired worker lease recovery, and delayed retries without continuous idle Neon wakeups.

---

## 5. Failure Handling & Rollback Procedures

1. **Failed Amplify Build:** Amplify preserves the previous live deployment automatically on failed builds; inspect build logs inside Amplify Console -> Build history -> `preBuild`/`build` steps.
2. **Faulty Storefront/Admin Release Rollback:** In **AWS Amplify Console -> App -> Branch -> Deployments**, select the previous known-good deployment and choose **Redeploy this version** (atomic CloudFront promotion, `<60s`, zero rebuild required).
3. **Database Schema Rollback:** Use backward-compatible additive (`expand-then-contract`) migrations so prior Amplify releases remain compatible. If an emergency restore is required, use **Neon Instant Point-in-Time Restore (PITR)** / Branch Restore to rewind to the timestamp immediately before migration (`6 hours` retention on Neon Free; up to `7–30 days` on Launch/Scale).
4. **Runaway Campaign Emergency Stop:** Click **Pause** or **Cancel** inside Admin -> Campaigns -> `[id]`, or set EventBridge Schedule state to `DISABLED` and set Lambda reserved concurrency to `0` temporarily via AWS CLI.
