import { prisma } from "@repo/database";
import { createLogger } from "@repo/utils";

const logger = createLogger("campaign-worker:queue");

export interface ClaimedRecipientRow {
  id: string;
  campaignId: string;
  contactId: string;
  recipientPhone: string;
  recipientName: string;
  variableSnapshot: Record<string, string>;
  attemptCount: number;
  maxAttempts: number;
}

/**
 * Atomically claims a bounded batch of QUEUED / RETRY_SCHEDULED recipients
 * belonging to RUNNING campaigns using PostgreSQL FOR UPDATE SKIP LOCKED.
 * Locks are released immediately at transaction commit before any HTTP calls.
 */
export async function claimCampaignBatch(params: {
  workerId: string;
  batchSize: number;
  leaseDurationMs?: number;
}): Promise<ClaimedRecipientRow[]> {
  const leaseMs = params.leaseDurationMs ?? 60_000;
  const now = new Date();
  const leaseUntil = new Date(now.getTime() + leaseMs);

  return prisma.$transaction(async (tx) => {
    const claimed = await tx.$queryRaw<
      Array<{
        id: string;
        campaignId: string;
        contactId: string;
        recipientPhone: string;
        recipientName: string;
        variableSnapshot: unknown;
        attemptCount: number;
        maxAttempts: number;
      }>
    >`
      WITH candidate AS (
        SELECT cr.id
        FROM "CampaignRecipient" cr
        INNER JOIN "Campaign" c ON c.id = cr."campaignId"
        WHERE cr.status IN ('QUEUED', 'RETRY_SCHEDULED')
          AND cr."nextAttemptAt" <= ${now}
          AND c.status = 'RUNNING'
        ORDER BY cr."createdAt" ASC
        FOR UPDATE OF cr SKIP LOCKED
        LIMIT ${params.batchSize}
      )
      UPDATE "CampaignRecipient" cr
      SET
        status = 'PROCESSING',
        "workerId" = ${params.workerId},
        "leaseExpiresAt" = ${leaseUntil},
        "attemptCount" = cr."attemptCount" + 1,
        "updatedAt" = ${now}
      FROM candidate
      WHERE cr.id = candidate.id
      RETURNING
        cr.id,
        cr."campaignId",
        cr."contactId",
        cr."recipientPhone",
        cr."recipientName",
        cr."variableSnapshot",
        cr."attemptCount",
        cr."maxAttempts"
    `;

    return claimed.map((r) => ({
      ...r,
      variableSnapshot: (r.variableSnapshot ?? {}) as Record<string, string>,
    }));
  });
}

/**
 * Recovers recipients stuck in PROCESSING whose worker lease has expired
 * (e.g., due to serverless function timeout or process crash).
 */
export async function reclaimExpiredLeases(): Promise<{
  requeued: number;
  failed: number;
}> {
  const expired = await prisma.campaignRecipient.findMany({
    where: {
      status: "PROCESSING",
      leaseExpiresAt: { lt: new Date() },
    },
    select: { id: true, attemptCount: true, maxAttempts: true },
    take: 500,
  });

  if (expired.length === 0) return { requeued: 0, failed: 0 };

  const toRequeue = expired
    .filter((r) => r.attemptCount < r.maxAttempts)
    .map((r) => r.id);
  const toFail = expired
    .filter((r) => r.attemptCount >= r.maxAttempts)
    .map((r) => r.id);

  if (toRequeue.length > 0) {
    await prisma.campaignRecipient.updateMany({
      where: { id: { in: toRequeue }, status: "PROCESSING" },
      data: {
        status: "RETRY_SCHEDULED",
        workerId: null,
        leaseExpiresAt: null,
        nextAttemptAt: new Date(Date.now() + 5_000),
      },
    });
  }

  if (toFail.length > 0) {
    await prisma.campaignRecipient.updateMany({
      where: { id: { in: toFail }, status: "PROCESSING" },
      data: {
        status: "FAILED",
        workerId: null,
        leaseExpiresAt: null,
        failureCode: "WORKER_LEASE_EXPIRED",
        failureReason: "Exceeded maximum worker attempts after lease expiration.",
      },
    });
  }

  logger.warn("Reclaimed expired worker leases", {
    requeued: toRequeue.length,
    failed: toFail.length,
  });

  return { requeued: toRequeue.length, failed: toFail.length };
}

/**
 * Marks RUNNING campaigns as COMPLETED once zero recipients remain in
 * QUEUED, RETRY_SCHEDULED, or PROCESSING states.
 */
export async function finalizeCompletedCampaigns(): Promise<number> {
  const running = await prisma.campaign.findMany({
    where: { status: "RUNNING" },
    select: { id: true },
  });

  let completed = 0;
  for (const camp of running) {
    const remaining = await prisma.campaignRecipient.count({
      where: {
        campaignId: camp.id,
        status: { in: ["QUEUED", "RETRY_SCHEDULED", "PROCESSING"] },
      },
    });
    if (remaining === 0) {
      const updated = await prisma.campaign.updateMany({
        where: { id: camp.id, status: "RUNNING" },
        data: { status: "COMPLETED", completedAt: new Date() },
      });
      completed += updated.count;
    }
  }
  return completed;
}
