import { NextRequest, NextResponse } from "next/server";
import { deleteMediaAsset } from "@repo/services";
import { withAdminApiAuth } from "@/lib/admin-auth";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAdminApiAuth(req.headers, ["CATALOG_MANAGER"], async (user) => {
    const { id } = await params;
    const res = await deleteMediaAsset(id, user);
    return NextResponse.json(res);
  });
}
