# Infrastructure Cost Estimation & Free-Tier Analysis

Target baseline infrastructure spend: **₹0 / month** within verified AWS, Neon, and Cloudinary free allowances for initial launch traffic, clearly separating optional paid upgrades, Meta WhatsApp messaging fees, and domain registration.

*(All service limits verified against current official provider documentation; none are assumed permanently unlimited.)*

---

## 1. Monthly Hosting & Managed Service Allowances

| Service | Plan Selected | Commercial Use Allowed? | Free Monthly Allowance | Behavior When Exhausted | Paid Upgrade (If Outgrown) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **AWS Amplify Hosting (Client + Admin)** | **Basic ($0/mo)** *(shared across both apps)* | **Yes** (Commercial use explicitly allowed) | **5 vCPU-hrs** compute + **400 GB-hrs** memory (builds + SSR combined), **100 GB** data transfer, **1M** CDN requests | Overages disabled by default; SSR & new builds pause until next cycle (no surprise bill) | **Amplify Pro ($20/mo):** 100 vCPU-hrs, 1 TB egress; **Pro Plus ($45/mo):** 150 vCPU-hrs |
| **Neon PostgreSQL** (`ap-southeast-1`) | **Free ($0/mo)** | Yes | **100 CU-hours** compute/mo, **1 GB** storage per project, **5 GB** egress, **6 hr** PITR restore, auto-suspend after 5 min idle | Compute pauses cleanly until cycle reset or upgrade | **Launch (usage-based):** ~$0.106/CU-hr + $0.35/GB-mo + 500 GB egress included |
| **AWS Lambda** (`campaign-worker`) | **On-Demand Always-Free Tier ($0/mo)** | Yes | **1M requests/mo** + **400,000 GB-seconds/mo** compute (permanent free tier across ARM64/x86) | Standard pay-as-you-go: $0.20/1M req + $0.00001333/GB-sec (ARM64) | Included seamlessly above free threshold |
| **Amazon EventBridge Scheduler** | **On-Demand Free Tier ($0/mo)** | Yes | **14M invocations/mo** free | $1.00 per additional 1M invocations | Essentially zero at campaign scale |
| **Cloudinary** (Media Storage & CDN) | **Free ($0/mo)** | Yes | **25 Credits/mo** (1 credit = 1,000 transformations OR 1 GB storage OR 1 GB delivery bandwidth) | Soft warnings, service throttled if severely abused (no auto-card bill) | **Plus ($89–$99/mo):** 225 credits |
| **GitHub Actions CI** | **Free Tier (Public/Private limits)** | Yes | 2,000 min/mo (private repos) / unlimited (public repos) | Stops/queues runs or requires spending cap | Standard Linux minute rates if over |

---

## 2. Why Our Architecture Stays Within Free Limits

1. **Amplify 5 vCPU-hour Compute Protection:**
   - Storefront routes use React Server Components, static generation (`/`, `/about`, `/contact`, `/privacy`, `/categories`, `/collections`, `/sitemap.xml`), and ISR caching (`60s`–`300s`) + CloudFront CDN edge headers (`immutable` on `/_next/static/*` & `/models/*`), minimizing SSR execution.
   - Builds use selective monorepo paths (`AMPLIFY_MONOREPO_APP_ROOT=client` / `admin`) + Turborepo + `.next/cache` + `node_modules` caching so rebuilds don't waste the 5 vCPU-hr pool.
2. **Neon 100 CU-hours & 1 GB Storage Optimization:**
   - Zero keep-alive loops; `allowExitOnIdle: true` (`idleTimeoutMillis: 15_000`) lets Neon scale to zero after 5 minutes of inactivity.
   - EventBridge Scheduler defaults to `DISABLED` when no campaigns are active/scheduled so Neon isn't woken every 5 minutes overnight.
   - **Estimated Storage Growth Calculation (12,000-contact scale + 100 products):**
     - `100` products + `270` variants + `406` images metadata: `< 2 MB`
     - `12,500` contacts + tags + consent events (`~1 KB/row`): `~18–25 MB`
     - **Single 12,000-recipient campaign:** `12,000` `CampaignRecipient` rows + `12,000` `MessageAttempt` rows + `~30,000` `WebhookEvent` rows (sent/delivered/read status updates) ≈ **`35–55 MB` per full campaign** (including PostgreSQL B-tree indexes).
     - With configurable retention (`180d` analytics, `365d` messages, pruning old webhook payloads cleanly), **10–12 full 12k campaigns per year fit well inside Neon's 1 GB Free storage cap**.
3. **Cloudinary 25-Credit Protection:**
   - Strictly restricted widths (`w_400`, `w_800`, `w_1200` + `f_auto,q_auto` and `4:5`/`1:1` standardized smart crops) prevent credit-draining permutation explosions.
   - Next.js `images: { unoptimized: true }` eliminates double image optimization charges across Amplify compute.
4. **AWS Lambda 12,000-Recipient Cost Calculation:**
   - At `256 MB` ARM64 (`0.25 GB`), draining 12,000 messages in `~10` async chained invocations (`~10s–15s` each = `~150s` total compute): `150s × 0.25 GB = 37.5 GB-seconds` — **< 0.01% of AWS Lambda's monthly 400,000 GB-seconds free allowance!**

---

## 3. Separate Third-Party Variable Costs (Excluded from ₹0 Hosting Target)

- **Meta WhatsApp Cloud API Messaging Fees:** Billed directly by Meta Platforms per conversation/delivered template message (for India `+91`, current estimated rate-card benchmark in `@repo/config`: ~₹0.86/Marketing message -> **12,000 Marketing messages ≈ ₹10,350 + applicable GST**; Utility/customer-service replies within 24h window are significantly lower/free). Configurable safety caps (`campaignDailyBudgetPaise`, `campaignMaxBudgetPaise`, `campaignMaxRecipients`) protect against accidental launches.
- **Custom Domain Registration & DNS:** Custom `.in` / `.com` annual registrar fees (typically ₹600–₹1,200/year; AWS Route 53 Hosted Zone if used adds ~$0.50/month + $0.40/M queries, OR free external registrar DNS with CNAME/ALIAS!).

---

## 4. Recommended Cost Guardrails Before Go-Live

1. Create an **AWS Budgets** Zero-Spend / ₹500 ($5) threshold alert in AWS Billing Console (`ap-southeast-1` + `us-east-1` global billing).
2. Keep AWS Amplify overage protection disabled (default) until business traffic deliberately justifies Pro (`$20/mo`).
3. Verify Cloudinary usage alerts at 75% of 25 credits inside Cloudinary Console.
