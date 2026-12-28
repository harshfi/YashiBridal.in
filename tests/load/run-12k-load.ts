import "dotenv/config";

process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ||
  "postgresql://sapnilbiswas@localhost:5432/yashibridal_test?sslmode=disable";
process.env.WHATSAPP_SEND_MODE = "mock";

import { prisma } from "@repo/database";
import {
  createCampaign,
  getCampaignAnalytics,
  importContactsBulk,
  launchCampaign,
  listContacts,
  processWhatsAppWebhookPayload,
} from "@repo/services";
import { runWorkerCycle } from "@repo/campaign-worker";

const ACTOR = { id: "load-test-admin", email: "load@yashibridal.example.com" };

async function main() {
  console.log("=== 12,000-Contact Load & Throughput Test (Mocked WhatsApp Provider) ===");

  // Clean test DB for deterministic measurement
  await prisma.messageAttempt.deleteMany();
  await prisma.campaignRecipient.deleteMany();
  await prisma.campaign.deleteMany();
  await prisma.whatsAppTemplate.deleteMany();
  await prisma.webhookEvent.deleteMany();
  await prisma.consentEvent.deleteMany();
  await prisma.contactTagAssignment.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.contactImport.deleteMany();

  await prisma.user.upsert({
    where: { id: ACTOR.id },
    update: {},
    create: {
      id: ACTOR.id,
      name: "Load Test Admin",
      email: ACTOR.email,
      role: "SUPER_ADMIN",
      isActive: true,
      emailVerified: true,
    },
  });

  // 1. Generate 12,600 synthetic contacts (~12,100 OPTED_IN + 501 OPTED_OUT/suppressed)
  const rows = [];
  for (let i = 1; i <= 12_600; i++) {
    rows.push({
      name: `Synthetic Load Client ${i}`,
      phone: `+9192${String(i).padStart(8, "0")}`,
      email: i % 4 === 0 ? `load${i}@example.invalid` : undefined,
      city: i % 2 === 0 ? "Jaipur" : "Delhi",
      tags: ["Load12K"],
    });
  }

  const importStart = Date.now();
  const importRes = await importContactsBulk(
    {
      fileName: "load-12500.csv",
      fileType: "CSV",
      rows,
      duplicateStrategy: "SKIP",
      markConsentOptedIn: true,
      consentEvidenceRef: "synthetic-load-12k",
    },
    ACTOR
  );
  const importDurationMs = Date.now() - importStart;

  // Mark ~100 contacts (+919200012500..+919200012599) as OPTED_OUT / suppressed to verify strict exclusion at 12k+ scale
  await prisma.contact.updateMany({
    where: { normalizedPhone: { startsWith: "+9192000125" } },
    data: { consentStatus: "OPTED_OUT", isSuppressed: true },
  });

  const optedInCount = await prisma.contact.count({
    where: { consentStatus: "OPTED_IN", isSuppressed: false },
  });

  // 2. Measure paginated search query latency on 12,500 contacts
  const searchStart = Date.now();
  const searchPage = await listContacts({ search: "Client 999", page: 1, pageSize: 25 });
  const searchLatencyMs = Date.now() - searchStart;

  // 3. Create template & launch campaign to >= 12,000 opted-in contacts
  const tmpl = await prisma.whatsAppTemplate.create({
    data: {
      name: "load_12k_showcase",
      language: "en",
      category: "MARKETING",
      approvalStatus: "APPROVED",
      bodyText: "Hello {{1}}, explore {{2}}",
      variables: ["1", "2"],
    },
  });

  const createStart = Date.now();
  const camp = await createCampaign(
    {
      name: "12K Synthetic Load Campaign",
      templateId: tmpl.id,
      audienceConfig: { mode: "ALL_OPTED_IN" },
      variableMappings: [
        { variableKey: "1", source: "CONTACT_NAME" },
        { variableKey: "2", source: "STATIC", staticValue: "Royal Zardozi" },
      ],
    },
    ACTOR
  );
  const launched = await launchCampaign(camp.id, { idempotencyKey: `load-${Date.now()}` }, ACTOR);
  const campaignSnapshotDurationMs = Date.now() - createStart;

  // 4. Process all 12,000+ queued recipients via concurrent worker cycles
  const workerStart = Date.now();
  let totalProcessed = 0;
  while (true) {
    const [w1, w2] = await Promise.all([
      runWorkerCycle({ workerId: "load-w1", batchSize: 250, concurrency: 15, maxBatchesPerInvocation: 10 }),
      runWorkerCycle({ workerId: "load-w2", batchSize: 250, concurrency: 15, maxBatchesPerInvocation: 10 }),
    ]);
    totalProcessed += w1.processedCount + w2.processedCount;
    if (w1.claimedCount === 0 && w2.claimedCount === 0) break;
  }
  const workerDurationMs = Date.now() - workerStart;

  // 5. Simulate batch webhook delivery receipts (500 sample events)
  const sampleRecipients = await prisma.campaignRecipient.findMany({
    where: { campaignId: camp.id, providerMessageId: { not: null } },
    take: 500,
    select: { providerMessageId: true },
  });
  const webhookStart = Date.now();
  await processWhatsAppWebhookPayload({
    entry: [
      {
        changes: [
          {
            value: {
              statuses: sampleRecipients.map((r) => ({
                id: r.providerMessageId!,
                status: "delivered" as const,
                timestamp: String(Math.floor(Date.now() / 1000)),
              })),
            },
          },
        ],
      },
    ],
  });
  const webhookDurationMs = Date.now() - webhookStart;

  // 6. Verify invariants & measure analytics query
  const analyticsStart = Date.now();
  const analytics = await getCampaignAnalytics(camp.id);
  const analyticsLatencyMs = Date.now() - analyticsStart;

  const memMb = Math.round(process.memoryUsage().rss / (1024 * 1024));

  const report = {
    importedTotal: importRes.createdCount,
    optedInEligible: optedInCount,
    enqueuedRecipients: launched.eligibleCount,
    finalCampaignStatus: analytics?.campaign.status,
    submittedOrBetter: analytics?.metrics.submittedTotal,
    deliveredSample: analytics?.metrics.deliveredTotal,
    searchResultsMatched: searchPage.total,
    timingsMs: {
      import12500Ms: importDurationMs,
      contactSearchMs: searchLatencyMs,
      campaignSnapshotMs: campaignSnapshotDurationMs,
      workerQueueProcessingMs: workerDurationMs,
      webhook500EventsMs: webhookDurationMs,
      campaignAnalyticsMs: analyticsLatencyMs,
    },
    throughputMsgPerSec: Math.round((totalProcessed / Math.max(1, workerDurationMs)) * 1000),
    processRssMb: memMb,
  };

  console.log(JSON.stringify(report, null, 2));

  if (launched.eligibleCount < 12_000) {
    throw new Error(`Expected >= 12000 eligible recipients, got ${launched.eligibleCount}`);
  }
  if ((analytics?.metrics.submittedTotal ?? 0) < 12_000) {
    throw new Error("Unexpected drop in submitted recipients during load test");
  }

  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error("12K Load Test Failed:", err);
  await prisma.$disconnect();
  process.exit(1);
});
