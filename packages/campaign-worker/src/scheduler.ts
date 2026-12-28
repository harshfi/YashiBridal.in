import { prisma, CampaignStatus, Prisma, RecipientStatus } from "@repo/database";
import { createLogger } from "@repo/utils";
import type { AudienceSelectionConfig, TemplateVariableMapping } from "@repo/types";

const logger = createLogger("campaign-worker:scheduler");

/**
 * Transitions due SCHEDULED campaigns (scheduledAt <= NOW()) to RUNNING and
 * populates their eligible recipient queue in bounded chunks.
 */
export async function promoteDueScheduledCampaigns(): Promise<number> {
  const due = await prisma.campaign.findMany({
    where: {
      status: CampaignStatus.SCHEDULED,
      scheduledAt: { lte: new Date() },
    },
    take: 10,
  });

  let promoted = 0;
  for (const camp of due) {
    const claimed = await prisma.campaign.updateMany({
      where: { id: camp.id, status: CampaignStatus.SCHEDULED },
      data: { status: CampaignStatus.RUNNING, startedAt: new Date() },
    });
    if (claimed.count === 0) continue;

    const audience = camp.audienceConfig as unknown as AudienceSelectionConfig;
    const mappings = (camp.variableMappings as unknown as TemplateVariableMapping[]) ?? [];

    const where: Prisma.ContactWhereInput = {
      isArchived: false,
      consentStatus: "OPTED_IN",
      isSuppressed: false,
    };
    if (audience.mode === "TAGS" && audience.tagIds?.length) {
      where.tags = { some: { tagId: { in: audience.tagIds } } };
    } else if (audience.mode === "CONTACTS" && audience.contactIds?.length) {
      where.id = { in: audience.contactIds };
    }

    let cursorId: string | undefined;
    let enqueued = 0;
    while (true) {
      const contacts = await prisma.contact.findMany({
        where,
        take: 1000,
        ...(cursorId ? { skip: 1, cursor: { id: cursorId } } : {}),
        orderBy: { id: "asc" },
        select: { id: true, name: true, normalizedPhone: true },
      });
      if (contacts.length === 0) break;

      const res = await prisma.campaignRecipient.createMany({
        data: contacts.map((c) => {
          const snapshot: Record<string, string> = {};
          for (const m of mappings) {
            snapshot[m.variableKey] =
              m.source === "CONTACT_NAME" ? c.name : (m.staticValue ?? m.fallbackValue ?? "");
          }
          return {
            campaignId: camp.id,
            contactId: c.id,
            recipientPhone: c.normalizedPhone,
            recipientName: c.name,
            variableSnapshot: snapshot as Prisma.InputJsonValue,
            status: RecipientStatus.QUEUED,
          };
        }),
        skipDuplicates: true,
      });
      enqueued += res.count;
      cursorId = contacts[contacts.length - 1]!.id;
      if (contacts.length < 1000) break;
    }

    if (enqueued === 0) {
      await prisma.campaign.update({
        where: { id: camp.id },
        data: { status: CampaignStatus.COMPLETED, completedAt: new Date() },
      });
    }

    logger.info("Promoted scheduled campaign", { campaignId: camp.id, enqueued });
    promoted++;
  }

  return promoted;
}
