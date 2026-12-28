# Campaign Operations & Consent Runbook

## 1. Consent & Eligibility Rules
- Contacts imported via CSV/XLSX default to `UNKNOWN` consent and are **excluded** from marketing campaigns unless documented consent evidence (`consentEvidenceRef`) is explicitly provided.
- Re-importing contacts **never overwrites** an existing `OPTED_OUT` or suppressed record.
- Clicking **Order on WhatsApp** or messaging the studio inbox does **not** subscribe a user to promotional campaigns.
- Inbound `STOP`, `UNSUBSCRIBE`, `CANCEL PROMOTIONS`, `रोकें`, or `बंद करें` messages immediately mark the contact `OPTED_OUT`, add them to `SuppressionEntry`, and transition any remaining `QUEUED` / `RETRY_SCHEDULED` campaign rows to `SKIPPED`.

## 2. Campaign Lifecycle & Controls
- **Dry-Run Mode:** Validates template variables, snapshots the audience, and executes worker cycles without sending live Meta API requests.
- **Pause / Resume:** Pausing stops workers from claiming new `QUEUED` rows (`RUNNING` -> `PAUSED`). Already-submitted messages cannot be recalled.
- **Cancel Unsent:** Marks remaining `QUEUED` and `RETRY_SCHEDULED` rows as `CANCELLED`.
- **Crash Recovery & Ambiguous Timeouts:** Worker leases expire after 60 seconds; `reclaimExpiredLeases()` recovers stalled rows. Network/HTTP timeouts (`504`/`AbortError`) transition to `UNKNOWN` instead of blindly resending potential duplicates.

## 3. Running 12,000+ Recipient Campaigns Within Tier Limits
If your Meta Business Portfolio limit is currently below 12,000/24h (e.g., 2,000 tier):
- Create reusable segments (e.g., split by tags or batches) OR pause/resume across 24-hour windows, and monitor failure codes (`130429` rate limit, `131031` account restriction).
- Any `ACCOUNT_RESTRICTED` error automatically pauses the active campaign to protect phone number quality rating.
