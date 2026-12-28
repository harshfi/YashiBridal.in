import { NextRequest, NextResponse } from "next/server";
import { searchCatalogueAutocomplete } from "@repo/services";

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q") ?? "";
    const results = await searchCatalogueAutocomplete(q);
    return NextResponse.json(results, {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: "SEARCH_FAILED",
          message: err instanceof Error ? err.message : "Failed to search catalogue",
        },
      },
      { status: 400 }
    );
  }
}
