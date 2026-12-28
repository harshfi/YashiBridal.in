import { prisma, RecipientStatus } from "@repo/database";
import { sendTemplateViaCloudApi } from "@repo/integrations/whatsapp";
import { createLogger } from "@repo/utils";
import type { ClaimedRecipientRow } from "./queue";
import { decideRetry } from "./retry";

const logger = createLogger("campaign-worker:dispatcher");

export interface DispatchOutcome {
  recipientId: string;
  finalStatus: RecipientStatus;
}

export async function dispatchClaimedRecipient(
  row: ClaimedRecipientRow
): Promise<DispatchOutcome> {
  const startedAt = Date.now();

  // 1. Re-verify campaign status & contact eligibility before external API call
  const [campaign, contact] = await Promise.all([
    prisma.campaign.findUnique({
      where: { id: row.campaignId },
      select: {
        id: true,
        status: true,
        isDryRun: true,
        headerMediaUrl: true,
        templateSnapshot: true,
      },
    }),
    prisma.contact.findUnique({
      where: { id: row.contactId },
      select: { id: true, consentStatus: true, isSuppressed: true, isArchived: true },
    }),
  ]);

  if (!campaign || campaign.status === "CANCELLED") {
    await prisma.campaignRecipient.update({
      where: { id: row.id },
      data: {
        status: RecipientStatus.CANCELLED,
        workerId: null,
        leaseExpiresAt: null,
      },
    });
    return { recipientId: row.id, finalStatus: RecipientStatus.CANCELLED };
  }

  if (campaign.status === "PAUSED") {
    await prisma.campaignRecipient.update({
      where: { id: row.id },
      data: {
        status: RecipientStatus.QUEUED,
        attemptCount: Math.max(0, row.attemptCount - 1),
        workerId: null,
        leaseExpiresAt: null,
      },
    });
    return { recipientId: row.id, finalStatus: RecipientStatus.QUEUED };
  }

  if (
    !contact ||
    contact.isArchived ||
    contact.isSuppressed ||
    contact.consentStatus !== "OPTED_IN"
  ) {
    await prisma.campaignRecipient.update({
      where: { id: row.id },
      data: {
        status: RecipientStatus.SKIPPED,
        workerId: null,
        leaseExpiresAt: null,
        failureReason: "Recipient ineligible or opted out before dispatch",
      },
    });
    return { recipientId: row.id, finalStatus: RecipientStatus.SKIPPED };
  }

  const template = campaign.templateSnapshot as {
    name: string;
    language: string;
    headerType?: string;
    variables?: string[];
  };
  const orderedVars = (template.variables ?? [])
    .slice()
    .sort((a, b) => Number(a) - Number(b))
    .map((key) => row.variableSnapshot[key] ?? "");

  // 2. Dry-run bypasses real provider HTTP call and simulates clean acceptance
  if (campaign.isDryRun) {
    const mockId = `dryrun_${row.id}`;
    await prisma.$transaction([
      prisma.messageAttempt.create({
        data: {
          campaignRecipientId: row.id,
          attemptNumber: row.attemptCount,
          outcome: "DRY_RUN_ACCEPTED",
          providerMessageId: mockId,
          httpStatus: 200,
          durationMs: Date.now() - startedAt,
        },
      }),
      prisma.campaignRecipient.update({
        where: { id: row.id },
        data: {
          status: RecipientStatus.SUBMITTED,
          providerMessageId: mockId,
          submittedAt: new Date(),
          workerId: null,
          leaseExpiresAt: null,
        },
      }),
    ]);
    return { recipientId: row.id, finalStatus: RecipientStatus.SUBMITTED };
  }

  // 3. Call official WhatsApp Cloud API (or explicit dev mock adapter)
  const result = await sendTemplateViaCloudApi({
    toE164: row.recipientPhone,
    templateName: template.name,
    language: template.language,
    bodyVariables: orderedVars,
    headerMediaUrl: campaign.headerMediaUrl,
    headerType: template.headerType,
  });

  const durationMs = Date.now() - startedAt;

  if (result.ok && result.providerMessageId) {
    await prisma.$transaction([
      prisma.messageAttempt.create({
        data: {
          campaignRecipientId: row.id,
          attemptNumber: row.attemptCount,
          outcome: result.isMock ? "MOCK_SUBMITTED" : "SUBMITTED",
          providerMessageId: result.providerMessageId,
          httpStatus: result.httpStatus,
          durationMs,
        },
      }),
      prisma.campaignRecipient.update({
        where: { id: row.id },
        data: {
          status: RecipientStatus.SUBMITTED,
          providerMessageId: result.providerMessageId,
          submittedAt: new Date(),
          workerId: null,
          leaseExpiresAt: null,
          failureCode: null,
          failureReason: null,
        },
      }),
    ]);
    return { recipientId: row.id, finalStatus: RecipientStatus.SUBMITTED };
  }

  // 4. Handle provider failure / rate-limit / ambiguous timeout
  if (result.errorCategory === "ACCOUNT_RESTRICTED") {
    logger.error("Account restricted error returned; pausing campaign", {
      campaignId: row.campaignId,
      errorCode: result.errorCode,
    });
    await prisma.campaign.updateMany({
      where: { id: row.campaignId, status: "RUNNING" },
      data: { status: "PAUSED" },
    });
  }

  const decision = decideRetry({
    errorCategory: result.errorCategory,
    attemptCount: row.attemptCount,
    maxAttempts: row.maxAttempts,
    retryAfterSeconds: result.retryAfterSeconds,
  });

  await prisma.$transaction([
    prisma.messageAttempt.create({
      data: {
        campaignRecipientId: row.id,
        attemptNumber: row.attemptCount,
        outcome: result.errorCategory,
        httpStatus: result.httpStatus,
        errorCode: result.errorCode ?? null,
        errorMessage: result.errorMessage ?? null,
        durationMs,
      },
    }),
    prisma.campaignRecipient.update({
      where: { id: row.id },
      data: {
        status: decision.terminalStatus as RecipientStatus,
        nextAttemptAt: decision.nextAttemptAt ?? new Date(),
        workerId: null,
        leaseExpiresAt: null,
        failureCode: result.errorCode ?? null,
        failureReason: result.errorMessage ?? null,
      },
    }),
  ]);

  return {
    recipientId: row.id,
    finalStatus: decision.terminalStatus as RecipientStatus,
  };
}
