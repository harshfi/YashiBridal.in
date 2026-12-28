# Deployment & Operations Guide (Vercel Hosting + Neon PostgreSQL, Zero Docker)

## 1. Architecture Overview

- **Customer Storefront (`client/`):** Deployed independently as a Vercel Next.js project (`www.yashibridal.in`) using `client/vercel.json` (Root Directory: `client`).
- **Admin, Webhooks & Cron Worker (`admin/`):** Deployed independently as a Vercel Next.js project (`admin.yashibridal.in`) using `admin/vercel.json` (Root Directory: `admin`).
- **Database:** **Neon Serverless PostgreSQL** (`neon.com`) connected via `DATABASE_URL` (pooled Neon URL with `?sslmode=require`) and Prisma 7 `@prisma/adapter-pg`. Neon scales to zero after 5 minutes of inactivity and auto-wakes automatically on the next request.
- **Background Campaign Processing:**
  - Launching a campaign (`POST /api/campaigns/[id]/launch`) triggers an initial bounded worker pass via Next.js `after()`.
  - Scheduled campaigns, retries, and large queued batches are processed via `/api/cron/campaign-worker` (authenticated with `Authorization: Bearer <CRON_SECRET>`):
    - **Vercel Hobby ($0/mo):** Daily fallback cron (`0 9 * * *` in `admin/vercel.json`) + external scheduler (e.g. GitHub Actions `schedule` or `cron-job.org`) calling `POST https://admin.yashibridal.in/api/cron/campaign-worker` with `CRON_SECRET`.
    - **Vercel Pro:** Change `admin/vercel.json` cron schedule to `* * * * *` for native 1-minute execution.
    - **Local / Standalone Worker:** `pnpm dev:worker` (or `node packages/campaign-worker/dist/cli.cjs`) can also run continuously from any Node host against Neon `DATABASE_URL`.
- **No Docker:** Zero Dockerfiles, containers, or Testcontainers are used anywhere.

## 2. Neon PostgreSQL Setup

1. Create a free project at **neon.com** (choose Singapore `aws-ap-southeast-1` or Mumbai if available on your plan).
2. Copy both Neon connection strings from the **Connect** modal:
   - **Direct connection URL** (recommended for migrations — e.g. `postgresql://...ep-...-direct.../neondb?sslmode=require`).
   - **Pooled connection URL** (recommended for Vercel serverless runtime `DATABASE_URL` — e.g. `postgresql://...ep-...-pooler.../neondb?sslmode=require`).
3. Apply the single authoritative Prisma schema & create your first `SUPER_ADMIN`:
   ```bash
   export NEON_DIRECT_URL="postgresql://..."
   DATABASE_URL="$NEON_DIRECT_URL" pnpm db:migrate:deploy
   DATABASE_URL="$NEON_DIRECT_URL" ADMIN_EMAIL="owner@yashibridal.in" ADMIN_PASSWORD="<strong-12+-char-password>" pnpm admin:create
   ```
   *(Optional demo data: `DATABASE_URL="$NEON_DIRECT_URL" pnpm db:seed`)*

## 3. Vercel Project 1 — Storefront (`client/`)

Create a Vercel project pointing at this GitHub repo:
- **Root Directory:** `client`
- **Build & Install Settings:** Auto-loaded from `client/vercel.json` (`cd .. && pnpm install --frozen-lockfile && pnpm --filter @repo/database db:generate`, build `cd .. && pnpm build:client`). Ensure **"Include source files outside of the Root Directory"** is enabled in Project Settings -> Build and Deployment.
- **Environment Variables:**
  - `DATABASE_URL` = Neon pooled connection string (`?sslmode=require`)
  - `NEXT_PUBLIC_APP_URL` = `https://www.yashibridal.in` (or your `*.vercel.app` preview/prod URL)
  - `CLOUDINARY_CLOUD_NAME` = `<your-cloud-name>` (e.g. `kjhesefs`)
  - `REVALIDATION_SECRET` = `<shared-random-32byte-hex>`
  - `ANALYTICS_ENABLED` = `true`

*(Do NOT add WhatsApp Cloud API secrets to `client/`.)*

## 4. Vercel Project 2 — Admin (`admin/`)

Create a second independent Vercel project pointing at the same GitHub repo:
- **Root Directory:** `admin`
- **Build & Install Settings:** Auto-loaded from `admin/vercel.json` (`cd .. && pnpm build:admin`). Enable **"Include source files outside of the Root Directory"**.
- **Environment Variables:**
  - `DATABASE_URL` = Neon pooled connection string (`?sslmode=require`)
  - `BETTER_AUTH_SECRET` = `<random-32byte-hex>`
  - `BETTER_AUTH_URL` = `https://admin.yashibridal.in`
  - `NEXT_PUBLIC_APP_URL` = `https://admin.yashibridal.in`
  - `STOREFRONT_URL` = `https://www.yashibridal.in`
  - `REVALIDATION_SECRET` = `<same-shared-secret-as-client>`
  - `CRON_SECRET` = `<random-32byte-hex>`
  - `CLOUDINARY_CLOUD_NAME` = `<your-cloud-name>`
  - `CLOUDINARY_API_KEY` = `<your-api-key>`
  - `CLOUDINARY_API_SECRET` = `<your-api-secret>`
  - `WHATSAPP_GRAPH_API_VERSION` = `v24.0`
  - `WHATSAPP_SEND_MODE` = `mock` (switch to `live` only when real Meta tokens are configured)
  - `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET` (when enabling live Meta Cloud API)

## 5. Backups & Cost Baseline

- **Vercel Hobby (2 projects):** \$0/month within Hobby personal/non-commercial limits (**Note:** Vercel Pro at \$20/seat/month is required for commercial teams and 1-minute `vercel.json` cron intervals).
- **Neon Free Tier:** \$0/month within 1 GB storage per project, 100 CU-hours/month, 5 GB egress, and 6-hour instant restore history. Upgrade to Neon Launch/Scale for higher traffic, longer PITR retention, or disabling scale-to-zero.
- **Cloudinary Free Tier:** \$0/month within 25 monthly credits.
- **Meta WhatsApp Cloud API:** Billed directly per delivered message by Meta (see `docs/WHATSAPP_SETUP.md`).
