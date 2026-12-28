import { NextRequest, NextResponse } from "next/server";
import { launchCampaign } from "@repo/services";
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
    return NextResponse.json({ item: campaign });
  });
}
