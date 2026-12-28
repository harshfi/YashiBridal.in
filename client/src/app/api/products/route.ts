import { NextRequest, NextResponse } from "next/server";
import { listPublicProducts } from "@repo/services";

export async function GET(req: NextRequest) {
  try {
    const query = Object.fromEntries(req.nextUrl.searchParams.entries());
    const data = await listPublicProducts(query);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_QUERY",
          message: err instanceof Error ? err.message : "Failed to fetch products",
        },
      },
      { status: 400 }
    );
  }
}
