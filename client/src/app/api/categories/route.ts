import { NextResponse } from "next/server";
import { listPublicCategories } from "@repo/services";

export async function GET() {
  const categories = await listPublicCategories();
  return NextResponse.json({ items: categories });
}
