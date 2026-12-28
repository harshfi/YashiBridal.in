import { runWorkerCycle } from "./worker";

/**
 * AWS Lambda handler invoked by EventBridge Scheduler (e.g. every 1 minute)
 * or direct async invocation when a campaign launches.
 * Packaged as a standard ZIP deployment bundle (`dist/lambda.cjs`), zero Docker required.
 */
export async function handler() {
  const result = await runWorkerCycle({
    batchSize: Number(process.env.CAMPAIGN_BATCH_SIZE || 100),
    concurrency: Number(process.env.CAMPAIGN_CONCURRENCY || 5),
    maxBatchesPerInvocation: 25,
  });

  return {
    statusCode: 200,
    body: JSON.stringify(result),
  };
}
