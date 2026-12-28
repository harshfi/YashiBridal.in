import { prisma, Prisma, CampaignStatus, RecipientStatus } from "@repo/database";
import { sendTemplateViaCloudApi } from "@repo/integrations/whatsapp";
import {
  buildSafeCsv,
  canTransitionCampaignStatus,
  estimateCampaignCost,
  normalizePhoneE164,
} from "@repo/utils";
import {
  audienceSelectionSchema,
  createCampaignSchema,
  testSendCampaignSchema,
} from "@repo/validators";
import type {
  AudienceSelectionConfig,
  AudienceValidationSummary,
  TemplateCategory,
  TemplateVariableMapping,
} from "@repo/types";
import { buildSegmentWhereInput } from "./segment.service";
import { recordAuditLog } from "./audit.service";
import { getStoreSettings } from "./settings.service";

async function buildAudienceWhere(config: AudienceSelectionConfig): Promise<Prisma.ContactWhereInput> {
  const base: Prisma.ContactWhereInput = { isArchived: false };

  if (config.mode === "ALL_OPTED_IN") {
    return base;
  }
  if (config.mode === "TAGS" && config.tagIds && config.tagIds.length > 0) {
    return { ...base, tags: { some: { tagId: { in: config.tagIds } } } };
  }
  if (config.mode === "IMPORTS" && config.importIds && config.importIds.length > 0) {
    return { ...base, importId: { in: config.importIds } };
  }
  if (config.mode === "CONTACTS" && config.contactIds && config.contactIds.length > 0) {
    return { ...base, id: { in: config.contactIds } };
  }
  if (config.mode === "SEGMENTS" && config.segmentIds && config.segmentIds.length > 0) {
    const segments = await prisma.contactSegment.findMany({
      where: { id: { in: config.segmentIds } },
    });
    if (segments.length === 0) return { id: "__none__" };
    return {
      AND: [base, { OR: segments.map((s) => buildSegmentWhereInput(s.rules)) }],
    };
  }
  return { id: "__none__" };
}

export async function validateCampaignAudience(
  rawAudience: unknown,
  templateCategory: TemplateCategory
): Promise<{
  summary: AudienceValidationSummary;
  costEstimate: ReturnType<typeof estimateCampaignCost>;
}> {
  const audience = audienceSelectionSchema.parse(rawAudience);
  const where = await buildAudienceWhere(audience);

  const [totalMatched, eligibleCount, optedOutExcluded, suppressedExcluded, missingConsentExcluded] =
    await Promise.all([
      prisma.contact.count({ where }),
      prisma.contact.count({
        where: { ...where, consentStatus: "OPTED_IN", isSuppressed: false },
      }),
      prisma.contact.count({
        where: { ...where, consentStatus: "OPTED_OUT" },
      }),
      prisma.contact.count({
        where: { ...where, isSuppressed: true, consentStatus: { not: "OPTED_OUT" } },
      }),
      prisma.contact.count({
        where: { ...where, consentStatus: "UNKNOWN", isSuppressed: false },
      }),
    ]);

  const countryGroups = await prisma.contact.groupBy({
    by: ["country"],
    where: { ...where, consentStatus: "OPTED_IN", isSuppressed: false },
    _count: { _all: true },
  });

  const costEstimate = estimateCampaignCost({
    countryCounts: countryGroups.map((g) => ({
      country: g.country,
      count: g._count._all,
    })),
    templateCategory,
  });

  return {
    summary: {
      totalMatched,
      eligibleCount,
      duplicateExcluded: 0,
      invalidPhoneExcluded: 0,
      optedOutExcluded,
      suppressedExcluded,
      missingConsentExcluded,
    },
    costEstimate,
  };
}

export async function createCampaign(
  rawInput: unknown,
  actor: { id: string; email: string }
) {
  const data = createCampaignSchema.parse(rawInput);
  const template = await prisma.whatsAppTemplate.findUnique({
    where: { id: data.templateId },
  });
  if (!template) {
    throw new Error("Selected WhatsApp template does not exist.");
  }
  if (template.approvalStatus !== "APPROVED") {
    throw new Error(
      `Template "${template.name}" has status ${template.approvalStatus}. Only APPROVED templates can be used in campaigns.`
    );
  }

  const requiredVars = (template.variables as string[]) ?? [];
  const providedKeys = new Set(data.variableMappings.map((m) => m.variableKey));
  for (const key of requiredVars) {
    if (!providedKeys.has(key)) {
      throw new Error(`Missing variable mapping for template placeholder {{${key}}}.`);
    }
  }

  const settings = await getStoreSettings();
  const { summary, costEstimate } = await validateCampaignAudience(
    data.audienceConfig,
    template.category as TemplateCategory
  );

  if (summary.eligibleCount > settings.campaignMaxRecipients) {
    throw new Error(
      `Eligible audience (${summary.eligibleCount}) exceeds configured safety cap (${settings.campaignMaxRecipients}).`
    );
  }

  const effectiveBudget = data.budgetCapPaise ?? settings.campaignMaxBudgetPaise;
  if (costEstimate.estimatedTotalInrPaise > effectiveBudget && !data.dryRun) {
    throw new Error(
      `Estimated campaign cost exceeds configured budget limit. Adjust audience or increase budget cap.`
    );
  }

  const campaign = await prisma.campaign.create({
    data: {
      name: data.name,
      description: data.description,
      purpose: data.purpose,
      templateId: template.id,
      templateSnapshot: {
        name: template.name,
        language: template.language,
        category: template.category,
        headerType: template.headerType,
        headerText: template.headerText,
        bodyText: template.bodyText,
        footerText: template.footerText,
        variables: template.variables,
      },
      status: data.scheduledAt ? CampaignStatus.SCHEDULED : CampaignStatus.DRAFT,
      audienceConfig: data.audienceConfig as Prisma.InputJsonValue,
      variableMappings: data.variableMappings as Prisma.InputJsonValue,
      headerMediaUrl: data.headerMediaUrl ?? null,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
      timezone: data.timezone,
      totalSelectedCount: summary.totalMatched,
      eligibleCount: summary.eligibleCount,
      excludedOptedOutCount: summary.optedOutExcluded,
      excludedSuppressedCount: summary.suppressedExcluded,
      excludedConsentCount: summary.missingConsentExcluded,
      estimatedCostPaise: costEstimate.estimatedTotalInrPaise,
      budgetCapPaise: effectiveBudget,
      isDryRun: data.dryRun,
      createdById: actor.id,
    },
    include: { template: true },
  });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "CAMPAIGN_CREATED",
    resourceType: "Campaign",
    resourceId: campaign.id,
    metadata: {
      name: campaign.name,
      eligibleCount: summary.eligibleCount,
      estimatedCostPaise: costEstimate.estimatedTotalInrPaise,
      isDryRun: data.dryRun,
    },
  });

  return campaign;
}

function resolveRecipientVariables(
  mappings: TemplateVariableMapping[],
  contact: { name: string },
  offerText?: string
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of mappings) {
    if (m.source === "CONTACT_NAME") {
      out[m.variableKey] = contact.name || m.fallbackValue || "Guest";
    } else if (m.source === "OFFER_TEXT") {
      out[m.variableKey] = offerText || m.staticValue || m.fallbackValue || "";
    } else {
      out[m.variableKey] = m.staticValue || m.fallbackValue || "";
    }
  }
  return out;
}

/**
 * Atomically snapshots eligible contacts into CampaignRecipient rows in bounded
 * batches (1,000 rows/batch) and transitions the campaign to RUNNING/QUEUED.
 * Uses launchIdempotencyKey / transactional status check to prevent duplicate launches.
 */
export async function launchCampaign(
  campaignId: string,
  options: { dryRun?: boolean; idempotencyKey?: string },
  actor: { id: string; email: string }
) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: { template: true },
  });
  if (!campaign) throw new Error("Campaign not found");
  if (campaign.template.approvalStatus !== "APPROVED") {
    throw new Error("Cannot launch campaign: template is not APPROVED.");
  }

  if (
    campaign.status === "RUNNING" ||
    campaign.status === "QUEUED" ||
    campaign.status === "COMPLETED"
  ) {
    throw new Error(`Campaign is already in ${campaign.status} state.`);
  }
  if (!canTransitionCampaignStatus(campaign.status, "RUNNING")) {
    throw new Error(`Invalid campaign transition from ${campaign.status} to RUNNING.`);
  }

  if (options.idempotencyKey) {
    const dup = await prisma.campaign.findUnique({
      where: { launchIdempotencyKey: options.idempotencyKey },
    });
    if (dup) {
      throw new Error("Duplicate campaign launch request prevented.");
    }
  }

  const audienceConfig = campaign.audienceConfig as unknown as AudienceSelectionConfig;
  const variableMappings = (campaign.variableMappings as unknown as TemplateVariableMapping[]) ?? [];
  const baseWhere = await buildAudienceWhere(audienceConfig);
  const eligibleWhere: Prisma.ContactWhereInput = {
    ...baseWhere,
    consentStatus: "OPTED_IN",
    isSuppressed: false,
  };

  // Mark RUNNING atomically first to guard against concurrent double-click launches
  const claimed = await prisma.campaign.updateMany({
    where: {
      id: campaignId,
      status: { in: ["DRAFT", "SCHEDULED", "PAUSED"] },
    },
    data: {
      status: CampaignStatus.RUNNING,
      startedAt: campaign.startedAt ?? new Date(),
      isDryRun: options.dryRun ?? campaign.isDryRun,
      ...(options.idempotencyKey ? { launchIdempotencyKey: options.idempotencyKey } : {}),
    },
  });

  if (claimed.count === 0) {
    throw new Error("Campaign was already launched concurrently.");
  }

  // Snapshot eligible contacts via keyset cursor in 1,000-row chunks (never loading all into memory)
  const BATCH_SIZE = 1000;
  let cursorId: string | undefined;
  let enqueuedCount = 0;
  const seenPhones = new Set<string>();
  let duplicateExcluded = 0;

  while (true) {
    const contacts = await prisma.contact.findMany({
      where: eligibleWhere,
      take: BATCH_SIZE,
      ...(cursorId ? { skip: 1, cursor: { id: cursorId } } : {}),
      orderBy: { id: "asc" },
      select: { id: true, name: true, normalizedPhone: true },
    });

    if (contacts.length === 0) break;

    const rowsToInsert: Prisma.CampaignRecipientCreateManyInput[] = [];
    for (const c of contacts) {
      if (seenPhones.has(c.normalizedPhone)) {
        duplicateExcluded++;
        continue;
      }
      seenPhones.add(c.normalizedPhone);
      rowsToInsert.push({
        campaignId: campaign.id,
        contactId: c.id,
        recipientPhone: c.normalizedPhone,
        recipientName: c.name,
        variableSnapshot: resolveRecipientVariables(variableMappings, c) as Prisma.InputJsonValue,
        status: RecipientStatus.QUEUED,
      });
    }

    if (rowsToInsert.length > 0) {
      const inserted = await prisma.campaignRecipient.createMany({
        data: rowsToInsert,
        skipDuplicates: true,
      });
      enqueuedCount += inserted.count;
    }

    cursorId = contacts[contacts.length - 1]!.id;
    if (contacts.length < BATCH_SIZE) break;
  }

  const updated = await prisma.campaign.update({
    where: { id: campaign.id },
    data: {
      eligibleCount: enqueuedCount,
      excludedDuplicateCount: duplicateExcluded,
      ...(enqueuedCount === 0
        ? { status: CampaignStatus.COMPLETED, completedAt: new Date() }
        : {}),
    },
  });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: updated.isDryRun ? "CAMPAIGN_DRY_RUN_LAUNCHED" : "CAMPAIGN_LAUNCHED",
    resourceType: "Campaign",
    resourceId: campaign.id,
    metadata: { enqueuedCount, duplicateExcluded, isDryRun: updated.isDryRun },
  });

  return updated;
}

export async function pauseCampaign(
  campaignId: string,
  actor: { id: string; email: string }
) {
  const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
  if (!campaign) throw new Error("Campaign not found");
  if (!canTransitionCampaignStatus(campaign.status, "PAUSED")) {
    throw new Error(`Cannot pause campaign from ${campaign.status} status.`);
  }

  const updated = await prisma.campaign.update({
    where: { id: campaignId },
    data: { status: CampaignStatus.PAUSED },
  });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "CAMPAIGN_PAUSED",
    resourceType: "Campaign",
    resourceId: campaignId,
  });

  return updated;
}

export async function resumeCampaign(
  campaignId: string,
  actor: { id: string; email: string }
) {
  const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
  if (!campaign) throw new Error("Campaign not found");
  if (campaign.status !== "PAUSED") {
    throw new Error(`Only PAUSED campaigns can be resumed (current: ${campaign.status}).`);
  }

  const updated = await prisma.campaign.update({
    where: { id: campaignId },
    data: { status: CampaignStatus.RUNNING },
  });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "CAMPAIGN_RESUMED",
    resourceType: "Campaign",
    resourceId: campaignId,
  });

  return updated;
}

export async function cancelCampaign(
  campaignId: string,
  actor: { id: string; email: string }
) {
  const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
  if (!campaign) throw new Error("Campaign not found");
  if (!canTransitionCampaignStatus(campaign.status, "CANCELLED")) {
    throw new Error(`Cannot cancel campaign in ${campaign.status} status.`);
  }

  const [updated, cancelledRecipients] = await prisma.$transaction([
    prisma.campaign.update({
      where: { id: campaignId },
      data: { status: CampaignStatus.CANCELLED, completedAt: new Date() },
    }),
    prisma.campaignRecipient.updateMany({
      where: {
        campaignId,
        status: { in: ["QUEUED", "RETRY_SCHEDULED"] },
      },
      data: { status: RecipientStatus.CANCELLED },
    }),
  ]);

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "CAMPAIGN_CANCELLED",
    resourceType: "Campaign",
    resourceId: campaignId,
    metadata: { cancelledUnsentCount: cancelledRecipients.count },
  });

  return updated;
}

export async function sendCampaignTestMessage(
  campaignId: string,
  rawInput: unknown,
  actor: { id: string; email: string }
) {
  const input = testSendCampaignSchema.parse(rawInput);
  const norm = normalizePhoneE164(input.testPhone, "IN");
  if (!norm.valid || !norm.e164) {
    throw new Error(norm.error ?? "Invalid test phone number");
  }

  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: { template: true },
  });
  if (!campaign) throw new Error("Campaign not found");

  const mappings = (campaign.variableMappings as unknown as TemplateVariableMapping[]) ?? [];
  const varsObj = resolveRecipientVariables(mappings, { name: input.sampleContactName });
  const orderedKeys = ((campaign.template.variables as string[]) ?? []).sort(
    (a, b) => Number(a) - Number(b)
  );
  const bodyVariables = orderedKeys.map((k) => varsObj[k] ?? "");

  const result = await sendTemplateViaCloudApi({
    toE164: norm.e164,
    templateName: campaign.template.name,
    language: campaign.template.language,
    bodyVariables,
    headerMediaUrl: campaign.headerMediaUrl,
    headerType: campaign.template.headerType,
  });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "CAMPAIGN_TEST_SENT",
    resourceType: "Campaign",
    resourceId: campaignId,
    metadata: { isMock: result.isMock, ok: result.ok },
  });

  return result;
}

export async function listCampaigns(page = 1, pageSize = 20) {
  const safePage = Math.max(1, page);
  const safeSize = Math.min(50, Math.max(1, pageSize));
  const [items, total] = await Promise.all([
    prisma.campaign.findMany({
      orderBy: { createdAt: "desc" },
      skip: (safePage - 1) * safeSize,
      take: safeSize,
      include: {
        template: { select: { name: true, category: true, language: true } },
        _count: { select: { recipients: true } },
      },
    }),
    prisma.campaign.count(),
  ]);
  return {
    items,
    total,
    page: safePage,
    pageSize: safeSize,
    totalPages: Math.max(1, Math.ceil(total / safeSize)),
  };
}

export async function getCampaignAnalytics(campaignId: string) {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: { template: true },
  });
  if (!campaign) return null;

  const grouped = await prisma.campaignRecipient.groupBy({
    by: ["status"],
    where: { campaignId },
    _count: { _all: true },
  });

  const counts: Record<RecipientStatus, number> = {
    QUEUED: 0,
    PROCESSING: 0,
    SUBMITTED: 0,
    SENT: 0,
    DELIVERED: 0,
    READ: 0,
    RETRY_SCHEDULED: 0,
    FAILED: 0,
    SKIPPED: 0,
    CANCELLED: 0,
    UNKNOWN: 0,
  };

  for (const row of grouped) {
    counts[row.status] = row._count._all;
  }

  const submittedTotal =
    counts.SUBMITTED + counts.SENT + counts.DELIVERED + counts.READ;
  const deliveredTotal = counts.DELIVERED + counts.READ;
  const readTotal = counts.READ;

  const failureReasons = await prisma.campaignRecipient.groupBy({
    by: ["failureCode", "failureReason"],
    where: { campaignId, status: "FAILED" },
    _count: { _all: true },
  });

  const referralVisits = await prisma.analyticsEvent.count({
    where: { campaignId, eventType: "CAMPAIGN_REFERRAL" },
  });
  const enquiryClicks = await prisma.analyticsEvent.count({
    where: { campaignId, eventType: "WHATSAPP_ORDER_CLICK" },
  });

  const eligible = Math.max(campaign.eligibleCount, 0);

  return {
    campaign,
    counts,
    metrics: {
      eligibleCount: eligible,
      submittedTotal,
      sentOrBetterTotal: counts.SENT + deliveredTotal,
      deliveredTotal,
      readTotal,
      failedTotal: counts.FAILED,
      submissionRate: eligible > 0 ? (submittedTotal / eligible) * 100 : 0,
      deliveryRate: submittedTotal > 0 ? (deliveredTotal / submittedTotal) * 100 : 0,
      readRate: deliveredTotal > 0 ? (readTotal / deliveredTotal) * 100 : 0,
      failureRate: eligible > 0 ? (counts.FAILED / eligible) * 100 : 0,
      referralVisits,
      enquiryClicks,
    },
    failureReasons: failureReasons.map((f) => ({
      code: f.failureCode ?? "UNKNOWN",
      reason: f.failureReason ?? "Unspecified failure",
      count: f._count._all,
    })),
  };
}

export async function listCampaignRecipients(params: {
  campaignId: string;
  status?: RecipientStatus;
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 25));

  const where: Prisma.CampaignRecipientWhereInput = {
    campaignId: params.campaignId,
    ...(params.status ? { status: params.status } : {}),
    ...(params.search
      ? {
          OR: [
            { recipientName: { contains: params.search, mode: "insensitive" } },
            { recipientPhone: { contains: params.search } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.campaignRecipient.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.campaignRecipient.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function exportCampaignReportCsv(campaignId: string): Promise<string> {
  const rows: Array<Array<unknown>> = [];
  let cursorId: string | undefined;

  while (true) {
    const batch = await prisma.campaignRecipient.findMany({
      where: { campaignId },
      take: 2000,
      ...(cursorId ? { skip: 1, cursor: { id: cursorId } } : {}),
      orderBy: { id: "asc" },
    });
    if (batch.length === 0) break;

    for (const r of batch) {
      rows.push([
        r.recipientName,
        r.recipientPhone,
        r.status,
        r.attemptCount,
        r.providerMessageId ?? "",
        r.submittedAt?.toISOString() ?? "",
        r.sentAt?.toISOString() ?? "",
        r.deliveredAt?.toISOString() ?? "",
        r.readAt?.toISOString() ?? "",
        r.failureCode ?? "",
        r.failureReason ?? "",
      ]);
    }
    cursorId = batch[batch.length - 1]!.id;
    if (batch.length < 2000) break;
  }

  return buildSafeCsv(
    [
      "RecipientName",
      "Phone",
      "Status",
      "Attempts",
      "ProviderMessageId",
      "SubmittedAt",
      "SentAt",
      "DeliveredAt",
      "ReadAt",
      "FailureCode",
      "FailureReason",
    ],
    rows
  );
}
