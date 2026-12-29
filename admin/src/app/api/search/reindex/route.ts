import { NextRequest, NextResponse } from "next/server";
import {
  rebuildAllSearchIndices,
  retryFailedSearchSyncJobs,
} from "@repo/services";
import { withAdminApiAuth } from "../../../../lib/admin-auth";

export async function POST(req: NextRequest) {
  return withAdminApiAuth(req.headers, ["CATALOG_MANAGER"], async (user) => {
    const body = (await req.json().catch(() => ({}))) as { action?: string };
    if (body.action === "retry_failed") {
      const result = await retryFailedSearchSyncJobs();
      return NextResponse.json({ action: "retry_failed", result });
    }
    const result = await rebuildAllSearchIndices(user);
    return NextResponse.json({ action: "rebuild", result });
  });
}
