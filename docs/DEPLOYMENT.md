# Deployment & Operations Guide (AWS Amplify + Lambda ZIP, Zero Docker)

## 1. Architecture Overview

- **Customer Storefront (`client/`):** Deployed independently on AWS Amplify Hosting (`www.example.com`).
- **Admin & Webhooks (`admin/`):** Deployed independently on AWS Amplify Hosting (`admin.example.com`).
- **Database:** Cloud-hosted PostgreSQL (Amazon RDS PostgreSQL, Neon, or Supabase Postgres) connected via `DATABASE_URL` and Prisma 7 `@prisma/adapter-pg`.
- **Background Worker (`packages/campaign-worker`):** Standard AWS Lambda ZIP deployment (`infrastructure/campaign-worker/package-lambda-zip.sh`) triggered every 1 minute by Amazon EventBridge Scheduler.
- **No Docker:** Zero Dockerfiles, containers, or Testcontainers are required anywhere.

## 2. AWS Amplify Gen 3 Setup (Following Official `deploy-with-ai-agents.md`)

1. **Prerequisites Verified Locally:**
   - AWS CLI v2 (`aws-cli/2.44.8` with `aws amplifygen3`) and the `aws-amplify` v3 agent skill are installed.
2. **Authenticate Your AWS Account:**
   ```bash
   aws login
   aws sts get-caller-identity
   ```
3. **Create & Deploy `client/` Independently:**
   ```bash
   cd client
   aws amplifygen3 create --name yashibridal-client
   aws amplifygen3 var set DATABASE_URL "<POSTGRES_URL>" --secret --app yashibridal-client
   aws amplifygen3 var set REVALIDATION_SECRET "<SHARED_SECRET>" --secret --app yashibridal-client
   aws amplifygen3 var set NEXT_PUBLIC_APP_URL "https://www.example.com" --app yashibridal-client
   aws amplifygen3 var set ANALYTICS_ENABLED "true" --app yashibridal-client
   aws amplifygen3 deploy --app yashibridal-client
   ```
4. **Create & Deploy `admin/` Independently:**
   ```bash
   cd admin
   aws amplifygen3 create --name yashibridal-admin
   aws amplifygen3 var set DATABASE_URL "<POSTGRES_URL>" --secret --app yashibridal-admin
   aws amplifygen3 var set BETTER_AUTH_SECRET "<32_CHAR_SECRET>" --secret --app yashibridal-admin
   aws amplifygen3 var set BETTER_AUTH_URL "https://admin.example.com" --app yashibridal-admin
   aws amplifygen3 var set STOREFRONT_URL "https://www.example.com" --app yashibridal-admin
   aws amplifygen3 var set REVALIDATION_SECRET "<SHARED_SECRET>" --secret --app yashibridal-admin
   aws amplifygen3 var set CLOUDINARY_CLOUD_NAME "<CLOUD_NAME>" --app yashibridal-admin
   aws amplifygen3 var set CLOUDINARY_API_KEY "<API_KEY>" --secret --app yashibridal-admin
   aws amplifygen3 var set CLOUDINARY_API_SECRET "<API_SECRET>" --secret --app yashibridal-admin
   aws amplifygen3 var set WHATSAPP_ACCESS_TOKEN "<META_TOKEN>" --secret --app yashibridal-admin
   aws amplifygen3 var set WHATSAPP_PHONE_NUMBER_ID "<PHONE_ID>" --app yashibridal-admin
   aws amplifygen3 var set WHATSAPP_BUSINESS_ACCOUNT_ID "<WABA_ID>" --app yashibridal-admin
   aws amplifygen3 var set WHATSAPP_VERIFY_TOKEN "<VERIFY_TOKEN>" --secret --app yashibridal-admin
   aws amplifygen3 var set WHATSAPP_APP_SECRET "<APP_SECRET>" --secret --app yashibridal-admin
   aws amplifygen3 var set WHATSAPP_GRAPH_API_VERSION "v24.0" --app yashibridal-admin
   aws amplifygen3 var set WHATSAPP_SEND_MODE "live" --app yashibridal-admin
   aws amplifygen3 deploy --app yashibridal-admin
   ```
   *(Pass `-e production` only after verifying the preview URL and confirming production rollout.)*

   Alternatively, connect the GitHub repository via `amplify.yml` in the AWS Amplify Console with two separate apps (`AMPLIFY_MONOREPO_APP_ROOT=client` and `AMPLIFY_MONOREPO_APP_ROOT=admin`).

## 3. Database Migrations & Backups
- **Controlled Single Migration Workflow:** Run `DATABASE_URL="<PROD_URL>" pnpm db:migrate:deploy` from CI or a trusted operator shell prior to code promotion. Never run destructive `prisma migrate reset` on production.
- **First Production Admin:** Run `DATABASE_URL="<PROD_URL>" ADMIN_EMAIL="..." ADMIN_PASSWORD="..." pnpm admin:create`.
- **Backups:** Enable automated daily snapshots & Point-in-Time Recovery (PITR) on your managed PostgreSQL provider (Neon/RDS/Amplify Pro).

## 4. Campaign Worker Lambda ZIP Deployment
```bash
bash infrastructure/campaign-worker/package-lambda-zip.sh
# Deploy packages/campaign-worker/dist/campaign-worker-lambda.zip via SAM / CloudFormation:
sam deploy --template-file infrastructure/campaign-worker/template.yaml --stack-name yashibridal-worker --capabilities CAPABILITY_IAM
```

## 5. Estimated Monthly Infrastructure Costs (India Low-Traffic Baseline)
- **AWS Amplify Hosting (Basic Free Tier, 2 apps):** \$0/month within 5 vCPU-hours hosting compute, 100 GB transfer, and 1M requests (Note: Basic tier pauses if exceeded; Pro is \$20/month/plan).
- **Cloud PostgreSQL (Neon Free / Supabase Free / RDS Free Tier):** \$0/month within 0.5–1 GB storage; ~\$15–\$25/month once scaling beyond free compute/storage limits.
- **Cloudinary Free Tier:** \$0/month within 25 monthly credits (1 credit = 1,000 transformations or 1 GB storage/bandwidth).
- **AWS Lambda + EventBridge Scheduler:** \$0/month within permanent free tier (1M Lambda requests + 400k GB-seconds + 14M Scheduler triggers/month). ~43,200 1-minute scheduler ticks/month uses < 5% of free allowances.
- **WhatsApp Cloud API:** Billed separately per delivered message by Meta (see `docs/WHATSAPP_SETUP.md`).
- **Note:** Zero costs are never guaranteed permanently; monitor AWS Billing Alerts and Cloudinary credit usage.
