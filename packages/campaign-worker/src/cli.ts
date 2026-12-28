import "dotenv/config";
import { createLogger } from "@repo/utils";
import { prisma } from "@repo/database";
import { runWorkerCycle } from "./worker";

const logger = createLogger("campaign-worker:cli");

async function main() {
  const once = process.argv.includes("--once");
  logger.info("Starting local campaign worker", { once });

  if (once) {
    const result = await runWorkerCycle({ maxBatchesPerInvocation: 200 });
    logger.info("Single worker pass finished", { ...result });
    await prisma.$disconnect();
    return;
  }

  let running = true;
  const stop = async () => {
    running = false;
    logger.info("Shutting down local campaign worker...");
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);

  while (running) {
    try {
      const res = await runWorkerCycle();
      const sleepMs = res.claimedCount > 0 ? 500 : 3000;
      await new Promise((r) => setTimeout(r, sleepMs));
    } catch (err) {
      logger.error("Worker loop error", {
        error: err instanceof Error ? err.message : "Unknown error",
      });
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
