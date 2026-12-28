import crypto from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createLogger } from "@repo/utils";

const logger = createLogger("client:revalidate");

const payloadSchema = z.object({
  tags: z.array(z.string().min(1)).default([]),
  paths: z.array(z.string().startsWith("/")).default([]),
  reason: z.string().optional(),
});

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(req: NextRequest) {
  const expectedSecret = process.env.REVALIDATION_SECRET?.trim();
  const providedSecret = req.headers.get("x-revalidation-secret")?.trim() ?? "";

  if (!expectedSecret || !timingSafeMatch(providedSecret, expectedSecret)) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Invalid revalidation secret" } },
      { status: 401 }
    );
  }

  try {
    const parsed = payloadSchema.parse(await req.json());
    for (const tag of parsed.tags) {
      revalidateTag(tag, "max");
    }
    for (const p of parsed.paths) {
      revalidatePath(p);
    }

    logger.info("Revalidated storefront cache", {
      tags: parsed.tags,
      paths: parsed.paths,
      reason: parsed.reason,
    });

    return NextResponse.json({
      revalidated: true,
      tags: parsed.tags,
      paths: parsed.paths,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_PAYLOAD",
          message: err instanceof Error ? err.message : "Invalid payload",
        },
      },
      { status: 400 }
    );
  }
}
