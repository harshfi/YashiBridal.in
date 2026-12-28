import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { runWorkerCycle } from "@repo/campaign-worker";
import { createLogger } from "@repo/utils";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const logger = createLogger("admin:cron:campaign-worker");

function isAuthorizedCronRequest(req: NextRequest): boolean {
  const configuredSecret = process.env.CRON_SECRET?.trim();
  if (!configuredSecret) {
    return process.env.NODE_ENV !== "production";
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) return false;

  const provided = authHeader.slice(prefix.length).trim();
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(configuredSecret, "utf8");
  if (a.length !== b.length) return false;

  return crypto.timingSafeEqual(a, b);
}

async function handleCron(req: NextRequest) {
  if (!isAuthorizedCronRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const batchSize = Number(process.env.CAMPAIGN_BATCH_SIZE || 100);
    const concurrency = Number(process.env.CAMPAIGN_CONCURRENCY || 5);
    const result = await runWorkerCycle({
      batchSize,
      concurrency,
      maxBatchesPerInvocation: 10,
    });

    return NextResponse.json({ ok: true, result });
  } catch (err) {
    logger.error("Cron campaign worker failed", {
      error: err instanceof Error ? err.message : "Unknown error",
    });
    return NextResponse.json(
      { ok: false, error: "Campaign worker execution failed" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
