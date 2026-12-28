import { after, NextRequest, NextResponse } from "next/server";
import { launchCampaign } from "@repo/services";
import { runWorkerCycle } from "@repo/campaign-worker";
import { launchCampaignSchema } from "@repo/validators";
import { withAdminApiAuth } from "@/lib/admin-auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAdminApiAuth(req.headers, ["CAMPAIGN_MANAGER"], async (user) => {
    const { id } = await params;
    const body = launchCampaignSchema.parse(await req.json());
    const idempotencyKey = req.headers.get("x-idempotency-key") ?? undefined;
    const campaign = await launchCampaign(
      id,
      { dryRun: body.dryRun, idempotencyKey },
      user
    );

    if (!body.dryRun && campaign.status === "RUNNING") {
      after(async () => {
        try {
          await runWorkerCycle({
            batchSize: Number(process.env.CAMPAIGN_BATCH_SIZE || 100),
            concurrency: Number(process.env.CAMPAIGN_CONCURRENCY || 5),
            maxBatchesPerInvocation: 5,
          });
        } catch {
          // Remaining batches are safely claimed by scheduled / cron worker passes.
        }
      });
    }

    return NextResponse.json({ item: campaign });
  });
}
