import { NextRequest, NextResponse } from "next/server";
import { updateCollection } from "@repo/services";
import { withAdminApiAuth } from "@/lib/admin-auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAdminApiAuth(req.headers, ["CATALOG_MANAGER"], async (user) => {
    const { id } = await params;
    const body = await req.json();
    const item = await updateCollection(id, body, user);
    return NextResponse.json({ item });
  });
}
