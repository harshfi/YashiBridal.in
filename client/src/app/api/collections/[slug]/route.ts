import { NextResponse } from "next/server";
import { getPublicCollectionBySlug, listPublicProducts } from "@repo/services";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const collection = await getPublicCollectionBySlug(slug);
  if (!collection) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Collection not found" } },
      { status: 404 }
    );
  }
  const products = await listPublicProducts({ collection: slug });
  return NextResponse.json({ collection, ...products });
}
