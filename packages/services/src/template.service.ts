import { prisma, Prisma } from "@repo/database";
import { syncTemplatesFromCloudApi } from "@repo/integrations/whatsapp";
import { createWhatsAppTemplateSchema } from "@repo/validators";
import { recordAuditLog } from "./audit.service";

export async function listTemplates(approvedOnly = false) {
  return prisma.whatsAppTemplate.findMany({
    where: approvedOnly ? { approvalStatus: "APPROVED" } : {},
    orderBy: [{ approvalStatus: "asc" }, { name: "asc" }],
  });
}

export async function syncWhatsAppTemplates(actor: { id: string; email: string }) {
  const { isMock, templates } = await syncTemplatesFromCloudApi();
  const now = new Date();

  const synced = [];
  for (const t of templates) {
    const rec = await prisma.whatsAppTemplate.upsert({
      where: { name_language: { name: t.name, language: t.language } },
      update: {
        metaTemplateId: t.metaTemplateId,
        category: t.category,
        approvalStatus: t.approvalStatus,
        headerType: t.headerType,
        headerText: t.headerText,
        bodyText: t.bodyText,
        footerText: t.footerText,
        buttons: t.buttons as Prisma.InputJsonValue,
        variables: t.variables as Prisma.InputJsonValue,
        lastSyncedAt: now,
      },
      create: {
        metaTemplateId: t.metaTemplateId,
        name: t.name,
        language: t.language,
        category: t.category,
        approvalStatus: t.approvalStatus,
        headerType: t.headerType,
        headerText: t.headerText,
        bodyText: t.bodyText,
        footerText: t.footerText,
        buttons: t.buttons as Prisma.InputJsonValue,
        variables: t.variables as Prisma.InputJsonValue,
        lastSyncedAt: now,
      },
    });
    synced.push(rec);
  }

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "WHATSAPP_TEMPLATES_SYNCED",
    resourceType: "WhatsAppTemplate",
    metadata: { count: synced.length, isMock },
  });

  return { isMock, count: synced.length, templates: synced };
}

export async function createWhatsAppTemplateDraft(
  rawInput: unknown,
  actor: { id: string; email: string }
) {
  const data = createWhatsAppTemplateSchema.parse(rawInput);
  const matches = data.bodyText.matchAll(/\{\{(\d+)\}\}/g);
  const vars = new Set<string>();
  for (const m of matches) {
    if (m[1]) vars.add(m[1]);
  }
  const variables = Array.from(vars).sort((a, b) => Number(a) - Number(b));

  const template = await prisma.whatsAppTemplate.create({
    data: {
      name: data.name,
      language: data.language,
      category: data.category,
      approvalStatus: "PENDING",
      headerType: data.headerType,
      headerText: data.headerText ?? null,
      bodyText: data.bodyText,
      footerText: data.footerText ?? null,
      buttons: data.buttons as Prisma.InputJsonValue,
      variables: variables as Prisma.InputJsonValue,
    },
  });

  await recordAuditLog({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "WHATSAPP_TEMPLATE_CREATED",
    resourceType: "WhatsAppTemplate",
    resourceId: template.id,
    metadata: { name: template.name, category: template.category },
  });

  return template;
}
