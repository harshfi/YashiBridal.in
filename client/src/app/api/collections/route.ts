import { NextResponse } from "next/server";
import { listPublicCollections } from "@repo/services";

export async function GET() {
  const collections = await listPublicCollections(false);
  return NextResponse.json({ items: collections });
}
