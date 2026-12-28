import { beforeAll, afterAll, describe, expect, it } from "vitest";

process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ||
  "postgresql://sapnilbiswas@localhost:5432/yashibridal_test?sslmode=disable";
process.env.WHATSAPP_SEND_MODE = "mock";

import { prisma } from "@repo/database";
import {
  archiveCategory,
  cancelCampaign,
  createCampaign,
  createCategory,
  createProduct,
  importContactsBulk,
  launchCampaign,
  listPublicProducts,
  parseCsvRows,
  pauseCampaign,
  processWhatsAppWebhookPayload,
  resumeCampaign,
  updateProduct,
} from "@repo/services";
import {
  claimCampaignBatch,
  reclaimExpiredLeases,
  runWorkerCycle,
} from "@repo/campaign-worker";

const ACTOR = { id: "test-admin", email: "test-admin@yashibridal.example.com" };

async function resetTestDb() {
  await prisma.messageAttempt.deleteMany();
  await prisma.campaignRecipient.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.whatsAppTemplate.deleteMany();
  await prisma.webhookEvent.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.consentEvent.deleteMany();
  await prisma.contactTagAssignment.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.contactImport.deleteMany();
  await prisma.suppressionEntry.deleteMany();
  await prisma.productCollection.deleteMany();
  await prisma.variant.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.adminAuditLog.deleteMany();
}

describe("PostgreSQL Integration Suite (No Docker)", () => {
  beforeAll(async () => {
    await resetTestDb();
    await prisma.user.upsert({
      where: { id: ACTOR.id },
      update: {},
      create: {
        id: ACTOR.id,
        name: "Integration Test Admin",
        email: ACTOR.email,
        role: "SUPER_ADMIN",
        isActive: true,
        emailVerified: true,
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("manages products, prevents unsafe category archival, and filters public catalogue", async () => {
    const cat = await createCategory(
      { name: "Bridal Lehengas", slug: "bridal-lehengas" },
      ACTOR
    );

    const prod = await createProduct(
      {
        name: "Crimson Test Lehenga",
        slug: "crimson-test-lehenga",
        shortDescription: "Handcrafted silk lehenga",
        fullDescription: "Detailed zardozi handwork bridal lehenga in raw silk.",
        basePricePaise: 9500000,
        categoryId: cat.id,
        variants: [{ name: "Crimson" }],
      },
      ACTOR
    );

    // Archiving a category with active products must fail
    await expect(archiveCategory(cat.id, ACTOR)).rejects.toThrow(/active product/);

    // Public list finds active product
    const publicBefore = await listPublicProducts({ search: "Crimson" });
    expect(publicBefore.total).toBe(1);

    // Deactivate product -> disappears from public catalogue
    await updateProduct(prod.id, { isActive: false }, ACTOR);
    const publicAfter = await listPublicProducts({ search: "Crimson" });
    expect(publicAfter.total).toBe(0);

    // Now category can be archived cleanly
    const archivedCat = await archiveCategory(cat.id, ACTOR);
    expect(archivedCat.isArchived).toBe(true);
  });

  it("deduplicates contacts, preserves OPTED_OUT on re-import, and handles STOP webhook mid-campaign", async () => {
    // 1. Seed a template
    const tmpl = await prisma.whatsAppTemplate.create({
      data: {
        name: "integration_promo",
        language: "en",
        category: "MARKETING",
        approvalStatus: "APPROVED",
        bodyText: "Hello {{1}}, check out {{2}}",
        variables: ["1", "2"],
      },
    });

    // 2. Import CSV with duplicates, invalid phone, and documented consent
    const csv = [
      "name,phone,email,tags",
      "Asha,+919800001001,asha@example.invalid,vip",
      "Asha Dup,+919800001001,,vip",
      "Bad Phone,12345,,",
      "Meera,+919800001002,meera@example.invalid,retail",
      "Retry Case,+919800009998,,",
      "Fail Case,+919800009997,,",
    ].join("\n");

    const rows = parseCsvRows(csv, {
      name: "name",
      phone: "phone",
      email: "email",
      tags: "tags",
    });

    const imp = await importContactsBulk(
      {
        fileName: "test.csv",
        fileType: "CSV",
        rows,
        duplicateStrategy: "SKIP",
        markConsentOptedIn: true,
        consentEvidenceRef: "integration-consent-ref",
      },
      ACTOR
    );

    expect(imp.createdCount).toBe(4);
    expect(imp.duplicateCount).toBe(1);
    expect(imp.invalidCount).toBe(1);

    // 3. Opt out Meera via inbound STOP webhook
    await processWhatsAppWebhookPayload({
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    id: "wamid.inbound.stop.1",
                    from: "919800001002",
                    timestamp: String(Math.floor(Date.now() / 1000)),
                    type: "text",
                    text: { body: "STOP" },
                  },
                ],
              },
            },
          ],
        },
      ],
    });

    // Re-importing Meera must NOT overwrite her OPTED_OUT status
    const reImport = await importContactsBulk(
      {
        fileName: "reimport.csv",
        fileType: "CSV",
        rows: [{ name: "Meera", phone: "+919800001002" }],
        duplicateStrategy: "UPDATE_NON_CONSENT",
        markConsentOptedIn: true,
        consentEvidenceRef: "should-not-override-optout",
      },
      ACTOR
    );
    expect(reImport.skippedOptOutCount).toBe(1);

    const meera = await prisma.contact.findUnique({
      where: { normalizedPhone: "+919800001002" },
    });
    expect(meera?.consentStatus).toBe("OPTED_OUT");

    // 4. Create & launch campaign (idempotency prevents duplicate launch)
    const camp = await createCampaign(
      {
        name: "Integration Campaign",
        templateId: tmpl.id,
        audienceConfig: { mode: "ALL_OPTED_IN" },
        variableMappings: [
          { variableKey: "1", source: "CONTACT_NAME" },
          { variableKey: "2", source: "STATIC", staticValue: "Bridal 2026" },
        ],
      },
      ACTOR
    );

    const launched = await launchCampaign(
      camp.id,
      { idempotencyKey: "idem-key-1" },
      ACTOR
    );
    expect(launched.eligibleCount).toBe(3); // Asha, Retry Case, Fail Case (Meera excluded)

    await expect(
      launchCampaign(camp.id, { idempotencyKey: "idem-key-1" }, ACTOR)
    ).rejects.toThrow();

    // 5. Pause & resume
    const paused = await pauseCampaign(camp.id, ACTOR);
    expect(paused.status).toBe("PAUSED");
    const resumed = await resumeCampaign(camp.id, ACTOR);
    expect(resumed.status).toBe("RUNNING");

    // 6. Run worker cycle: Asha -> SUBMITTED, Fail Case -> FAILED, Retry Case -> RETRY_SCHEDULED
    const cycle = await runWorkerCycle({ batchSize: 10, concurrency: 2 });
    expect(cycle.processedCount).toBe(3);

    const ashaRecip = await prisma.campaignRecipient.findFirst({
      where: { campaignId: camp.id, recipientPhone: "+919800001001" },
    });
    expect(ashaRecip?.status).toBe("SUBMITTED");
    expect(ashaRecip?.providerMessageId).toBeTruthy();

    // 7. Out-of-order & duplicate webhooks: DELIVERED then stale SENT must keep DELIVERED
    const wamid = ashaRecip!.providerMessageId!;
    const nowTs = String(Math.floor(Date.now() / 1000));
    await processWhatsAppWebhookPayload({
      entry: [
        {
          changes: [
            {
              value: {
                statuses: [
                  { id: wamid, status: "delivered", timestamp: nowTs },
                  { id: wamid, status: "delivered", timestamp: nowTs }, // duplicate
                  { id: wamid, status: "sent", timestamp: String(Number(nowTs) - 10) }, // stale
                ],
              },
            },
          ],
        },
      ],
    });

    const afterWebhook = await prisma.campaignRecipient.findUnique({
      where: { id: ashaRecip!.id },
    });
    expect(afterWebhook?.status).toBe("DELIVERED");

    // 8. Simulate expired worker lease recovery & campaign cancellation
    const retryRecip = await prisma.campaignRecipient.findFirst({
      where: { campaignId: camp.id, recipientPhone: "+919800009998" },
    });
    expect(retryRecip?.status).toBe("RETRY_SCHEDULED");

    await prisma.campaignRecipient.update({
      where: { id: retryRecip!.id },
      data: {
        status: "PROCESSING",
        workerId: "crashed-worker",
        leaseExpiresAt: new Date(Date.now() - 60_000),
      },
    });
    const reclaimed = await reclaimExpiredLeases();
    expect(reclaimed.requeued).toBe(1);

    // Concurrent claim test: two workers must never claim the same row
    await prisma.campaignRecipient.update({
      where: { id: retryRecip!.id },
      data: { nextAttemptAt: new Date(Date.now() - 1000) },
    });
    const [claimA, claimB] = await Promise.all([
      claimCampaignBatch({ workerId: "wA", batchSize: 10 }),
      claimCampaignBatch({ workerId: "wB", batchSize: 10 }),
    ]);
    expect(claimA.length + claimB.length).toBe(1);

    // Cancel remaining
    await prisma.campaignRecipient.update({
      where: { id: retryRecip!.id },
      data: { status: "QUEUED", leaseExpiresAt: null },
    });
    const cancelled = await cancelCampaign(camp.id, ACTOR);
    expect(cancelled.status).toBe("CANCELLED");
  });
});
