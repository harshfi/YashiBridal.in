import { NextRequest, NextResponse } from "next/server";
import { listAuditLogs } from "@repo/services";
import { withAdminApiAuth } from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  return withAdminApiAuth(req.headers, ["SUPER_ADMIN", "ANALYST"], async () => {
    const sp = req.nextUrl.searchParams;
    const data = await listAuditLogs({
      page: Number(sp.get("page") ?? 1),
      pageSize: Number(sp.get("pageSize") ?? 25),
      resourceType: sp.get("resourceType") ?? undefined,
      action: sp.get("action") ?? undefined,
    });
    return NextResponse.json(data);
  });
}
