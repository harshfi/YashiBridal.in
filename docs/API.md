# API Reference

## Client Storefront Endpoints (`client/src/app/api`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/products` | Public | Server-filtered, sorted, paginated active products (`search`, `category`, `collection`, `color`, `fabric`, `minPricePaise`, `maxPricePaise`, `sort`, `page`, `pageSize`). |
| `GET` | `/api/products/[slug]` | Public | Single active product + variants + 3D model metadata + related products. |
| `GET` | `/api/categories` | Public | Active non-archived categories with active product counts. |
| `GET` | `/api/categories/[slug]` | Public | Category details + filtered products. |
| `GET` | `/api/collections` | Public | Active collections. |
| `GET` | `/api/collections/[slug]` | Public | Collection details + filtered products. |
| `POST` | `/api/analytics/event` | Public | Non-blocking first-party event ingestion (`PRODUCT_VIEW`, `WHATSAPP_ORDER_CLICK`, etc.). |
| `POST` | `/api/subscribe` | Public | Explicit opt-in WhatsApp marketing consent form (disabled if `subscriptionEnabled` is false). |
| `POST` | `/api/revalidate` | `x-revalidation-secret` | Timing-safe authenticated Next.js cache tag/path invalidation endpoint. |
| `GET` | `/api/health` | Public | Storefront & PostgreSQL connectivity health check. |

## Admin Application Endpoints (`admin/src/app/api`)

All admin endpoints (except `/api/auth/[...all]`, `/api/webhooks/whatsapp`, and `/api/health`) require a valid Better Auth session verified on the server via `requireAdminSession()` and RBAC role check.

### Authentication & Health
- `GET/POST /api/auth/[...all]` — Better Auth handler (public registration disabled; rate limited).
- `GET /api/health` — Admin & PostgreSQL connectivity check.

### Catalogue & Media (`CATALOG_MANAGER` / `SUPER_ADMIN`)
- `GET/POST /api/products`, `GET/PATCH/DELETE /api/products/[id]`
- `GET/POST /api/categories`, `PATCH/DELETE /api/categories/[id]`
- `GET/POST /api/collections`, `PATCH /api/collections/[id]`
- `POST /api/upload-signature` — Generates signed Cloudinary upload params (API secret stays server-side).
- `GET/POST /api/media`, `DELETE /api/media/[id]`

### Contacts & Segments (`CAMPAIGN_MANAGER` / `ANALYST` / `SUPER_ADMIN`)
- `GET/POST/PATCH /api/contacts`, `PATCH/DELETE /api/contacts/[id]`
- `POST /api/contacts/import` — Multipart CSV/XLSX import supporting 12,000+ rows.
- `GET /api/contacts/import/[id]?download=errors` — Import summary & formula-safe error CSV.
- `GET /api/contacts/export` — Formula-safe CSV export via keyset cursor pagination.
- `GET/POST /api/segments`, `PATCH /api/segments/[id]`

### WhatsApp, Webhooks & Campaigns (`CAMPAIGN_MANAGER` / `SUPER_ADMIN`)
- `GET/POST /api/templates`, `POST /api/templates/sync`
- `GET/POST /api/campaigns`, `GET/PATCH /api/campaigns/[id]`
- `POST /api/campaigns/[id]/validate`, `test`, `launch`, `pause`, `resume`, `cancel`
- `GET /api/campaigns/[id]/recipients`, `analytics`, `export`
- `GET /api/messages`, `POST /api/messages/send`
- `GET/POST /api/webhooks/whatsapp` — Meta verification challenge & HMAC-SHA256 raw-body signed webhook processor.

### Platform (`SUPER_ADMIN` / `ANALYST`)
- `GET /api/analytics`
- `GET/PATCH /api/settings`
- `GET /api/audit-logs`
