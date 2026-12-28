import { prisma, ConsentStatus } from "@repo/database";
import { publicSubscribeSchema } from "@repo/validators";
import { normalizePhoneE164 } from "@repo/utils";
import { recordAuditLog } from "./audit.service";

export async function recordPublicMarketingSubscription(rawInput: unknown) {
  const data = publicSubscribeSchema.parse(rawInput);

  const existing = await prisma.contact.findUnique({
    where: { normalizedPhone: data.phone },
  });

  if (existing?.isSuppressed) {
    // Preserve suppression until explicitly cleared or re-opted in by admin/user
    const updated = await prisma.contact.update({
      where: { id: existing.id },
      data: {
        name: data.name,
        city: data.city ?? existing.city,
        consentStatus: ConsentStatus.OPTED_IN,
        consentTimestamp: new Date(),
        consentSource: "STOREFRONT_PRIVACY_FORM",
        consentEvidenceRef: `web-optin-${Date.now()}`,
        isSuppressed: false,
        suppressionReason: null,
        unsubscribeAt: null,
      },
    });
    await prisma.suppressionEntry.deleteMany({
      where: { normalizedPhone: data.phone },
    });
    await prisma.consentEvent.create({
      data: {
        contactId: updated.id,
        previousState: existing.consentStatus,
        newState: ConsentStatus.OPTED_IN,
        source: "STOREFRONT_PRIVACY_FORM",
        evidenceRef: updated.consentEvidenceRef,
        notes: "Customer explicitly opted back in via storefront subscription form.",
      },
    });
    return updated;
  }

  if (existing) {
    const updated = await prisma.contact.update({
      where: { id: existing.id },
      data: {
        name: data.name,
        city: data.city ?? existing.city,
        consentStatus: ConsentStatus.OPTED_IN,
        consentTimestamp: new Date(),
        consentSource: "STOREFRONT_PRIVACY_FORM",
        consentEvidenceRef: `web-optin-${Date.now()}`,
        unsubscribeAt: null,
      },
    });
    await prisma.consentEvent.create({
      data: {
        contactId: updated.id,
        previousState: existing.consentStatus,
        newState: ConsentStatus.OPTED_IN,
        source: "STOREFRONT_PRIVACY_FORM",
        evidenceRef: updated.consentEvidenceRef,
      },
    });
    return updated;
  }

  const normalized = normalizePhoneE164(data.phone, "IN");
  const contact = await prisma.contact.create({
    data: {
      name: data.name,
      normalizedPhone: data.phone,
      country: normalized.country ?? "IN",
      city: data.city ?? null,
      source: "WEBSITE_SUBSCRIPTION",
      consentStatus: ConsentStatus.OPTED_IN,
      consentTimestamp: new Date(),
      consentSource: "STOREFRONT_PRIVACY_FORM",
      consentEvidenceRef: `web-optin-${Date.now()}`,
      consentEvents: {
        create: {
          previousState: ConsentStatus.UNKNOWN,
          newState: ConsentStatus.OPTED_IN,
          source: "STOREFRONT_PRIVACY_FORM",
          evidenceRef: `web-optin-${Date.now()}`,
        },
      },
    },
  });

  return contact;
}

export async function processOptOutByPhone(params: {
  phone: string;
  source: string;
  reason: string;
  actorUserId?: string | null;
  actorEmail?: string | null;
}) {
  const normalized = normalizePhoneE164(params.phone, "IN");
  const phone = normalized.e164 ?? params.phone;
  const now = new Date();

  await prisma.suppressionEntry.upsert({
    where: { normalizedPhone: phone },
    update: { reason: params.reason, source: params.source },
    create: { normalizedPhone: phone, reason: params.reason, source: params.source },
  });

  const contact = await prisma.contact.findUnique({
    where: { normalizedPhone: phone },
  });

  if (!contact) {
    return { updated: false, skippedRecipients: 0 };
  }

  const previousState = contact.consentStatus;

  const skippedCount = await prisma.$transaction(async (tx) => {
    await tx.contact.update({
      where: { id: contact.id },
      data: {
        consentStatus: ConsentStatus.OPTED_OUT,
        unsubscribeAt: now,
        isSuppressed: true,
        suppressionReason: params.reason,
      },
    });

    await tx.consentEvent.create({
      data: {
        contactId: contact.id,
        previousState,
        newState: ConsentStatus.OPTED_OUT,
        source: params.source,
        notes: params.reason,
      },
    });

    // Exclude unsubscribed contact from all remaining unsent campaign recipients
    const res = await tx.campaignRecipient.updateMany({
      where: {
        contactId: contact.id,
        status: { in: ["QUEUED", "RETRY_SCHEDULED"] },
      },
      data: {
        status: "SKIPPED",
        failureReason: `Contact opted out (${params.source})`,
      },
    });

    return res.count;
  });

  if (params.actorUserId) {
    await recordAuditLog({
      actorUserId: params.actorUserId,
      actorEmail: params.actorEmail,
      action: "CONTACT_OPTED_OUT",
      resourceType: "Contact",
      resourceId: contact.id,
      metadata: { source: params.source, skippedRecipients: skippedCount },
    });
  }

  return { updated: true, contactId: contact.id, skippedRecipients: skippedCount };
}

export async function updateContactConsentAdmin(
  contactId: string,
  newState: ConsentStatus,
  source: string,
  evidenceRef: string | null,
  actor: { id: string; email: string }
) {
  const existing = await prisma.contact.findUnique({ where: { id: contactId } });
  if (!existing) throw new Error("Contact not found");

  if (newState === "OPTED_OUT") {
    return processOptOutByPhone({
      phone: existing.normalizedPhone,
      source,
      reason: evidenceRef || "Marked opted out by administrator",
      actorUserId: actor.id,
      actorEmail: actor.email,
    });
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const c = await tx.contact.update({
      where: { id: contactId },
      data: {
        consentStatus: newState,
        consentTimestamp: newState === "OPTED_IN" ? now : existing.consentTimestamp,
        consentSource: source,
        consentEvidenceRef: evidenceRef,
        isSuppressed: false,
        suppressionReason: null,
        unsubscribeAt: null,
      },
    });

    await tx.suppressionEntry.deleteMany({
      where: { normalizedPhone: existing.normalizedPhone },
    });

    await tx.consentEvent.create({
      data: {
        contactId,
        previousState: existing.consentStatus,
        newState,
        source,
        evidenceRef,
      },
    });

    return c;
  });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "CONSENT_UPDATED",
    resourceType: "Contact",
    resourceId: contactId,
    metadata: { previousState: existing.consentStatus, newState, source },
  });

  return updated;
}

export async function listSuppressionEntries(page = 1, pageSize = 30) {
  const safePage = Math.max(1, page);
  const safeSize = Math.min(100, Math.max(1, pageSize));
  const [items, total] = await Promise.all([
    prisma.suppressionEntry.findMany({
      orderBy: { createdAt: "desc" },
      skip: (safePage - 1) * safeSize,
      take: safeSize,
    }),
    prisma.suppressionEntry.count(),
  ]);
  return {
    items,
    total,
    page: safePage,
    pageSize: safeSize,
    totalPages: Math.max(1, Math.ceil(total / safeSize)),
  };
}
