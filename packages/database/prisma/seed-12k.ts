import "dotenv/config";
import { prisma } from "../src/client";
import { ConsentStatus } from "@prisma/client";

/**
 * Generates 12,000 synthetic Indian contacts (+919100000001..+919100012000)
 * in bounded batches of 1,000 for load testing without touching real phone numbers.
 */
async function main() {
  const TOTAL = 12_000;
  const BATCH_SIZE = 1_000;
  const start = Date.now();

  console.log(`Generating ${TOTAL} synthetic contacts for load testing...`);

  const tag = await prisma.contactTag.upsert({
    where: { name: "LoadTest-12K" },
    update: {},
    create: { name: "LoadTest-12K", color: "#57534E" },
  });

  const cities = ["Jaipur", "Delhi", "Mumbai", "Surat", "Lucknow", "Kolkata"];
  let inserted = 0;

  for (let offset = 0; offset < TOTAL; offset += BATCH_SIZE) {
    const batchRows: Array<{
      name: string;
      normalizedPhone: string;
      email: string | null;
      country: string;
      city: string;
      source: string;
      consentStatus: ConsentStatus;
      consentTimestamp: Date | null;
      consentSource: string | null;
      consentEvidenceRef: string | null;
      isSuppressed: boolean;
    }> = [];

    const now = new Date();
    for (let i = 1; i <= BATCH_SIZE && offset + i <= TOTAL; i++) {
      const idx = offset + i;
      const phone = `+9191${String(idx).padStart(8, "0")}`;
      const isOptedIn = idx % 10 !== 0; // 90% opted-in, 10% opted-out/unknown mix
      const isOptedOut = idx % 20 === 0;
      const consentStatus: ConsentStatus = isOptedIn
        ? "OPTED_IN"
        : isOptedOut
          ? "OPTED_OUT"
          : "UNKNOWN";

      batchRows.push({
        name: `Load Test Contact ${idx}`,
        normalizedPhone: phone,
        email: idx % 3 === 0 ? `loadtest${idx}@example.invalid` : null,
        country: "IN",
        city: cities[idx % cities.length]!,
        source: "LOAD_TEST_GENERATOR",
        consentStatus,
        consentTimestamp: consentStatus === "OPTED_IN" ? now : null,
        consentSource: consentStatus === "OPTED_IN" ? "SYNTHETIC_LOAD_SEED" : null,
        consentEvidenceRef: consentStatus === "OPTED_IN" ? `load-${idx}` : null,
        isSuppressed: isOptedOut,
      });
    }

    const res = await prisma.contact.createMany({
      data: batchRows,
      skipDuplicates: true,
    });
    inserted += res.count;
  }

  // Assign LoadTest-12K tag in one SQL statement for speed
  await prisma.$executeRaw`
    INSERT INTO "ContactTagAssignment" ("contactId", "tagId")
    SELECT c.id, ${tag.id}
    FROM "Contact" c
    WHERE c.source = 'LOAD_TEST_GENERATOR'
    ON CONFLICT DO NOTHING
  `;

  console.log(
    `Synthetic 12K seed finished in ${Date.now() - start}ms. Newly inserted: ${inserted}.`
  );
}

main()
  .catch((err) => {
    console.error("12K seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
