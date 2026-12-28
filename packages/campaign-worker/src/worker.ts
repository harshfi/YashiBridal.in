import crypto from "node:crypto";
import { createLogger } from "@repo/utils";
import {
  claimCampaignBatch,
  finalizeCompletedCampaigns,
  reclaimExpiredLeases,
} from "./queue";
import { runWithConcurrency } from "./rate-limiter";
import { dispatchClaimedRecipient } from "./dispatcher";
import { promoteDueScheduledCampaigns } from "./scheduler";

const logger = createLogger("campaign-worker:runner");

export interface WorkerCycleOptions {
  workerId?: string;
  batchSize?: number;
  concurrency?: number;
  maxBatchesPerInvocation?: number;
}

export interface WorkerCycleResult {
  promotedScheduled: number;
  reclaimed: { requeued: number; failed: number };
  claimedCount: number;
  processedCount: number;
  finalizedCampaigns: number;
  durationMs: number;
}

/**
 * Executes a bounded worker invocation (safe for serverless cron or local CLI loop).
 */
export async function runWorkerCycle(
  options: WorkerCycleOptions = {}
): Promise<WorkerCycleResult> {
  const startedAt = Date.now();
  const workerId = options.workerId ?? `worker_${crypto.randomBytes(4).toString("hex")}`;
  const batchSize =
    options.batchSize ?? Number(process.env.CAMPAIGN_BATCH_SIZE || 100);
  const concurrency =
    options.concurrency ?? Number(process.env.CAMPAIGN_CONCURRENCY || 5);
  const maxBatches = options.maxBatchesPerInvocation ?? 20;

  const promotedScheduled = await promoteDueScheduledCampaigns();
  const reclaimed = await reclaimExpiredLeases();

  let claimedCount = 0;
  let processedCount = 0;

  for (let b = 0; b < maxBatches; b++) {
    const batch = await claimCampaignBatch({ workerId, batchSize });
    if (batch.length === 0) break;
    claimedCount += batch.length;

    await runWithConcurrency(batch, concurrency, async (row) => {
      await dispatchClaimedRecipient(row);
      processedCount++;
    });
  }

  const finalizedCampaigns = await finalizeCompletedCampaigns();

  const summary: WorkerCycleResult = {
    promotedScheduled,
    reclaimed,
    claimedCount,
    processedCount,
    finalizedCampaigns,
    durationMs: Date.now() - startedAt,
  };

  if (claimedCount > 0 || promotedScheduled > 0 || finalizedCampaigns > 0) {
    logger.info("Worker cycle completed", { workerId, ...summary });
  }

  return summary;
}
