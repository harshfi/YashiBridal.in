import { NextRequest, NextResponse } from "next/server";
import {
  getStoreSettings,
  recordPublicMarketingSubscription,
} from "@repo/services";

export async function POST(req: NextRequest) {
  try {
    const settings = await getStoreSettings();
    if (!settings.subscriptionEnabled) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "SUBSCRIPTION_DISABLED",
            message: "Marketing subscriptions are currently disabled.",
          },
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    await recordPublicMarketingSubscription(body);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INVALID_SUBSCRIPTION",
          message:
            err instanceof Error ? err.message : "Could not process subscription",
        },
      },
      { status: 400 }
    );
  }
}
