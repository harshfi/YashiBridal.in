# Meta WhatsApp Cloud API & `wa.me` Setup Guide

## 1. Two Distinct WhatsApp Integrations

1. **Customer-Initiated `wa.me` Enquiries (Always Active):**
   - Works completely independently of Meta Cloud API credentials.
   - Configured via Admin **Settings -> WhatsApp Enquiry Number** (`+91...`).
   - Clicking **Order on WhatsApp** opens `https://wa.me/<digits>?text=...` with product name, code, selected variant, requested quantity, unit price, indicative total, and product URL. The customer reviews and sends the message manually.
2. **Official Meta WhatsApp Cloud API (Bulk Campaigns & Inbox):**
   - Uses Meta Graph API (`v24.0` configurable via `WHATSAPP_GRAPH_API_VERSION`).
   - Requires a Meta Developer App, Meta Business Portfolio, System User permanent access token, Phone Number ID, and WhatsApp Business Account (WABA) ID.

## 2. Number Onboarding & Coexistence Note
- Do not assume an existing personal or standard WhatsApp Business App number can automatically serve Cloud API broadcasts without migration or WhatsApp Business App Coexistence onboarding in Meta Business Manager.
- If using a dedicated Cloud API number for bulk broadcasts while keeping a separate studio WhatsApp number for `wa.me` customer replies, configure the studio number in Admin **Settings -> WhatsApp Enquiry Number** and the Cloud API Phone Number ID in server environment variables.

## 3. Webhook Configuration
Configure in **Meta App Dashboard -> WhatsApp -> Configuration**:
- **Callback URL:** `https://admin.example.com/api/webhooks/whatsapp`
- **Verify Token:** Must match `WHATSAPP_VERIFY_TOKEN`
- **Subscribed Fields:** `messages` (covers inbound messages, `STOP` opt-outs, and `sent`/`delivered`/`read`/`failed` status updates)
- **App Secret:** Set `WHATSAPP_APP_SECRET` so `POST /api/webhooks/whatsapp` verifies `X-Hub-Signature-256`.

## 4. Messaging Limits & Estimated India Pricing
- **Portfolio Tiers:** New Business Portfolios start at **250 unique users / 24h** rolling window, scaling to **2,000**, **10,000**, **100,000**, and **Unlimited** based on Business Verification and message quality/volume.
- **Estimated Meta India Rate Card (Estimates Only):**
  - Marketing Templates: ~₹0.8631 / delivered message
  - Utility / Authentication Templates: ~₹0.1150 / delivered message
  - Service (Free-form replies inside 24h customer window): First 1,000/month free, ~₹0.1150 thereafter.
- **12,000-Contact Marketing Campaign Estimate:** ~₹10,357 + applicable taxes (always verified in Step 5 of the Campaign Wizard against your configured budget cap).
