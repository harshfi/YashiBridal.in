# AWS Amplify Dual-Application Setup Guide

Step-by-step instructions to deploy `client/` (public storefront) and `admin/` (private dashboard) as two independent AWS Amplify Hosting applications connected to this single GitHub repository and shared Neon PostgreSQL database.

---

## 1. Prerequisites

- Shared **Neon PostgreSQL** project created in **`aws-ap-southeast-1` (Singapore)**:
  - Note **Direct URL** (`ep-...-direct...`) for Prisma migrations.
  - Note **Pooled URL** (`ep-...-pooler...`) for runtime Amplify apps & AWS Lambda.
- **Cloudinary** account (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
- Generated secrets (`openssl rand -hex 32` for each):
  - `BETTER_AUTH_SECRET`
  - `REVALIDATION_SECRET` (shared identically between Client & Admin Amplify apps)
  - `CRON_SECRET`
- **No Docker** required anywhere.

---

## 2. Create Amplify App 1 — Public Storefront (`client/`)

1. Open **AWS Amplify Console** in **`ap-southeast-1` (Singapore)** -> **Create new app** -> **GitHub**.
2. Select repository **`harshfi/YashiBridal.in`** and branch **`main`**.
3. On **App settings -> Build settings**, note that root [`amplify.yml`](./amplify.yml) automatically defines `applications` for `client` and `admin`.
4. Navigate to **Hosting -> Environment variables** and add:
   - `AMPLIFY_MONOREPO_APP_ROOT` = `client` (**Required** to bind the `client` block in `amplify.yml` and isolate build triggers)
   - `NODE_ENV` = `production`
   - `DATABASE_URL` = `<NEON_POOLED_URL>?sslmode=require` (prefer least-privilege read role + analytics append role)
   - `DB_POOL_MAX` = `3`
   - `NEXT_PUBLIC_APP_URL` = `https://www.example.com` (temporarily use the default `https://main.<app-id>.amplifyapp.com` until custom domain setup)
   - `CLOUDINARY_CLOUD_NAME` = `<your-cloud-name>`
   - `REVALIDATION_SECRET` = `<shared-revalidation-secret>`
   - `ANALYTICS_ENABLED` = `true`
5. Ensure Node.js version **22** is active (or default AWS Linux 2023 + Corepack `pnpm@10.0.0`).
6. Save and deploy. Verify `https://<client-domain>/api/health` returns `{"status":"ok","database":"connected"}`.

*(Security check: Do NOT add `BETTER_AUTH_SECRET`, `CLOUDINARY_API_SECRET`, or any `WHATSAPP_*` variables to the Client Amplify app.)*

---

## 3. Create Amplify App 2 — Private Admin Dashboard (`admin/`)

1. Return to **AWS Amplify Console** (`ap-southeast-1`) -> **Create new app** -> **GitHub**.
2. Connect the **same repository** (`harshfi/YashiBridal.in`, branch `main`).
3. Under **Hosting -> Environment variables**, add:
   - `AMPLIFY_MONOREPO_APP_ROOT` = `admin` (**Required**)
   - `NODE_ENV` = `production`
   - `DATABASE_URL` = `<NEON_POOLED_URL>?sslmode=require`
   - `DB_POOL_MAX` = `3`
   - `BETTER_AUTH_SECRET` = `<better-auth-32byte-hex>`
   - `BETTER_AUTH_URL` = `https://admin.example.com` (use Amplify URL first until custom domain attaches)
   - `BETTER_AUTH_TRUSTED_ORIGINS` = `https://admin.example.com`
   - `NEXT_PUBLIC_APP_URL` = `https://admin.example.com`
   - `STOREFRONT_URL` = `https://www.example.com` (must match Client Amplify URL)
   - `REVALIDATION_SECRET` = `<same-shared-revalidation-secret>`
   - `CLOUDINARY_CLOUD_NAME` = `<your-cloud-name>`
   - `CLOUDINARY_API_KEY` = `<your-api-key>`
   - `CLOUDINARY_API_SECRET` = `<your-api-secret>`
   - `WHATSAPP_SEND_MODE` = `live` (must not be `mock` when `NODE_ENV=production`)
   - `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`
   - `WHATSAPP_GRAPH_API_VERSION` = `v24.0`
   - `CRON_SECRET` = `<cron-32byte-hex>`
   - *(After deploying Lambda worker in Section 5)*:
     - `CAMPAIGN_WORKER_LAMBDA_NAME` = `yashibridal-campaign-worker-production`
     - `AWS_REGION` = `ap-southeast-1`
     - `AWS_LAMBDA_ACCESS_KEY_ID` & `AWS_LAMBDA_SECRET_ACCESS_KEY` (least-privilege IAM user allowed ONLY `lambda:InvokeFunction` on that single ARN)
4. Deploy and verify `https://<admin-domain>/api/health` returns `{"status":"ok","service":"admin-platform"}`.

---

## 4. Custom Domains, HTTPS & DNS Architecture

Once production domain `example.com` is ready:

1. **Client Amplify App -> Hosting -> Custom domains:**
   - Add `example.com` and `www.example.com`.
   - Configure root apex `example.com` to redirect cleanly (`301`) to `https://www.example.com` (or vice versa matching `NEXT_PUBLIC_APP_URL`).
   - Add the AWS Certificate Manager (ACM) CNAME validation record and ALIAS / ANAME / CNAME records at your DNS provider.
2. **Admin Amplify App -> Hosting -> Custom domains:**
   - Add subdomain `admin.example.com`.
   - Point `admin` CNAME at your DNS provider to the Amplify CloudFront target.
3. Update `NEXT_PUBLIC_APP_URL`, `STOREFRONT_URL`, `BETTER_AUTH_URL`, and `BETTER_AUTH_TRUSTED_ORIGINS` across both apps and trigger a rebuild so `.env.production` captures final domains.
4. Set **Meta WhatsApp Webhook Callback URL** to `https://admin.example.com/api/webhooks/whatsapp` with your `WHATSAPP_VERIFY_TOKEN`.

---

## 5. Deploy Zero-Docker Campaign Worker (AWS Lambda + EventBridge)

1. Build the ZIP deployment artifact locally or via CI:
   ```bash
   pnpm --filter @repo/campaign-worker build:lambda
   ```
   *(Produces `packages/campaign-worker/dist/lambda.zip`, ~2.0 MB compressed Node.js 22 bundle — zero Docker needed.)*
2. Deploy via AWS SAM CLI in `ap-southeast-1`:
   ```bash
   sam deploy \
     --template-file infrastructure/campaign-worker/template.yaml \
     --stack-name yashibridal-campaign-worker-prod \
     --region ap-southeast-1 \
     --capabilities CAPABILITY_IAM \
     --parameter-overrides \
       EnvironmentName=production \
       DatabaseUrl="$NEON_POOLED_URL" \
       WhatsAppAccessToken="$WA_TOKEN" \
       WhatsAppPhoneNumberId="$WA_PHONE_ID" \
       WhatsAppBusinessAccountId="$WA_WABA_ID" \
       WhatsAppSendMode=live \
       SchedulerState=DISABLED
   ```
   *(Keep `SchedulerState=DISABLED` unless active/scheduled campaigns require periodic checks so Neon scales to zero cleanly when idle; immediate campaign launches trigger Lambda asynchronously.)*
