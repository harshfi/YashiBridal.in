import { createLogger } from "@repo/utils";
import { prisma } from "@repo/database";
import { validateWhatsAppSendMode } from "@repo/config/env";
import { invokeLambdaAsync } from "@repo/integrations";
import { runWorkerCycle } from "./worker";

const logger = createLogger("campaign-worker:lambda");

export interface LambdaWorkerEvent {
  source?: string;
  campaignId?: string;
  maxBatchesPerInvocation?: number;
  chainDepth?: number;
}

const MAX_CHAIN_DEPTH = 25;

/**
 * AWS Lambda handler for bounded WhatsApp campaign batch processing (Zero Docker).
 * Keeps Prisma pg.Pool warm across invocations and self-chains asynchronously when
 * queued recipients remain so 12,000+ campaigns drain reliably without idle polling.
 */
export async function handler(event: LambdaWorkerEvent = {}) {
  const sendMode = (process.env.WHATSAPP_SEND_MODE || "mock") as "live" | "mock";
  validateWhatsAppSendMode(
    process.env.NODE_ENV || "development",
    sendMode,
    process.env.WHATSAPP_ACCESS_TOKEN,
    process.env.WHATSAPP_PHONE_NUMBER_ID
  );

  const activeCount = await prisma.campaign.count({
    where: {
      OR: [
        { status: { in: ["QUEUED", "RUNNING"] } },
        { status: "SCHEDULED", scheduledAt: { lte: new Date() } },
      ],
    },
  });

  if (activeCount === 0) {
    return {
      ok: true,
      idle: true,
      hasMoreWork: false,
      claimedCount: 0,
      processedCount: 0,
    };
  }

  const batchSize = Number(process.env.CAMPAIGN_BATCH_SIZE || 100);
  const maxBatches =
    event.maxBatchesPerInvocation ??
    Number(process.env.CAMPAIGN_LAMBDA_MAX_BATCHES || 15);

  const summary = await runWorkerCycle({
    batchSize,
    concurrency: Number(process.env.CAMPAIGN_CONCURRENCY || 5),
    maxBatchesPerInvocation: maxBatches,
  });

  const remainingQueued = await prisma.campaignRecipient.count({
    where: {
      campaign: { status: { in: ["QUEUED", "RUNNING"] } },
      status: { in: ["QUEUED", "RETRY_SCHEDULED"] },
    },
  });

  const depth = event.chainDepth ?? 0;
  let chained = false;
  const selfName = process.env.AWS_LAMBDA_FUNCTION_NAME?.trim();
  if (
    remainingQueued > 0 &&
    summary.processedCount > 0 &&
    selfName &&
    depth < MAX_CHAIN_DEPTH
  ) {
    const chainRes = await invokeLambdaAsync({
      functionName: selfName,
      payload: {
        source: "lambda-self-chain",
        campaignId: event.campaignId,
        maxBatchesPerInvocation: maxBatches,
        chainDepth: depth + 1,
      },
    });
    chained = chainRes.invoked;
  }

  logger.info("Lambda campaign pass complete", {
    source: event.source ?? "direct",
    ...summary,
    remainingQueued,
    chained,
  });

  return {
    ok: true,
    idle: false,
    hasMoreWork: remainingQueued > 0,
    remainingQueued,
    chained,
    ...summary,
  };
}
