import { NextRequest, NextResponse } from "next/server";
import { recordAnalyticsEvent } from "@repo/services";

export async function POST(req: NextRequest) {
  if (process.env.ANALYTICS_ENABLED === "false") {
    return NextResponse.json({ ok: true, disabled: true });
  }

  try {
    const body = await req.json();
    await recordAnalyticsEvent(body);
    return NextResponse.json({ ok: true }, { status: 202 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
