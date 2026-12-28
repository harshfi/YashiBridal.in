import type { CampaignStatus, RecipientStatus } from "@repo/types";

const ALLOWED_CAMPAIGN_TRANSITIONS: Record<CampaignStatus, CampaignStatus[]> = {
  DRAFT: ["SCHEDULED", "QUEUED", "RUNNING", "CANCELLED"],
  SCHEDULED: ["QUEUED", "RUNNING", "PAUSED", "CANCELLED"],
  QUEUED: ["RUNNING", "PAUSED", "CANCELLED", "FAILED"],
  RUNNING: ["PAUSED", "COMPLETED", "CANCELLED", "FAILED"],
  PAUSED: ["RUNNING", "QUEUED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
  FAILED: ["QUEUED", "CANCELLED"],
};

export function canTransitionCampaignStatus(
  from: CampaignStatus,
  to: CampaignStatus
): boolean {
  if (from === to) return true;
  return ALLOWED_CAMPAIGN_TRANSITIONS[from].includes(to);
}

const DELIVERY_RANK: Record<RecipientStatus, number> = {
  QUEUED: 1,
  RETRY_SCHEDULED: 1,
  PROCESSING: 2,
  UNKNOWN: 3,
  SUBMITTED: 4,
  SENT: 5,
  DELIVERED: 6,
  READ: 7,
  FAILED: 8,
  SKIPPED: 8,
  CANCELLED: 8,
};

/**
 * Prevents older or out-of-order WhatsApp webhook events from regressing
 * a recipient's delivery state (e.g. SENT must not overwrite DELIVERED or READ).
 */
export function shouldAdvanceRecipientWebhookStatus(
  current: RecipientStatus,
  incoming: "SENT" | "DELIVERED" | "READ" | "FAILED"
): boolean {
  if (current === "SKIPPED" || current === "CANCELLED") return false;
  if (incoming === "FAILED") {
    return current !== "DELIVERED" && current !== "READ";
  }
  return DELIVERY_RANK[incoming] > DELIVERY_RANK[current];
}
