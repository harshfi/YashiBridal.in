import { NextResponse } from "next/server";
import { getPublicCategoryBySlug, listPublicProducts } from "@repo/services";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const category = await getPublicCategoryBySlug(slug);
  if (!category) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Category not found" } },
      { status: 404 }
    );
  }
  const products = await listPublicProducts({ category: slug });
  return NextResponse.json({ category, ...products });
}
