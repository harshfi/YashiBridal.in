import { NextRequest, NextResponse } from "next/server";
import { createCategory, listAdminCategories } from "@repo/services";
import { withAdminApiAuth } from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  return withAdminApiAuth(req.headers, undefined, async () => {
    const items = await listAdminCategories();
    return NextResponse.json({ items });
  });
}

export async function POST(req: NextRequest) {
  return withAdminApiAuth(req.headers, ["CATALOG_MANAGER"], async (user) => {
    const body = await req.json();
    const item = await createCategory(body, user);
    return NextResponse.json({ item }, { status: 201 });
  });
}
