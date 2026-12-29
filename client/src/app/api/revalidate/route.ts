import crypto from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createLogger } from "@repo/utils";

const logger = createLogger("client:revalidate");

const MAX_SIGNATURE_AGE_MS = 5 * 60 * 1000;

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

function verifyHmacSignature(
  rawBody: string,
  secret: string,
  timestampHeader: string,
  signatureHeader: string
): boolean {
  const ts = Number(timestampHeader);
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > MAX_SIGNATURE_AGE_MS) {
    return false;
  }
  const expected = `sha256=${crypto
    .createHmac("sha256", secret)
    .update(`${timestampHeader}.${rawBody}`)
    .digest("hex")}`;
  return timingSafeMatch(signatureHeader, expected);
}

export async function POST(req: NextRequest) {
  const expectedSecret = process.env.REVALIDATION_SECRET?.trim();
  const providedSecret = req.headers.get("x-revalidation-secret")?.trim() ?? "";
  const timestampHeader = req.headers.get("x-revalidation-timestamp")?.trim() ?? "";
  const signatureHeader = req.headers.get("x-revalidation-signature")?.trim() ?? "";

  if (!expectedSecret) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Invalid revalidation secret" } },
      { status: 401 }
    );
  }

  const rawBody = await req.text();

  const hasSignatureHeaders = Boolean(timestampHeader || signatureHeader);
  const signatureValid = hasSignatureHeaders
    ? verifyHmacSignature(rawBody, expectedSecret, timestampHeader, signatureHeader)
    : false;
  const secretValid = Boolean(providedSecret) && timingSafeMatch(providedSecret, expectedSecret);

  // If HMAC headers are provided, they must validate strictly; otherwise accept exact secret header.
  if (hasSignatureHeaders ? !signatureValid : !secretValid) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Invalid revalidation credentials" } },
      { status: 401 }
    );
  }

  try {
    const parsed = payloadSchema.parse(JSON.parse(rawBody));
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
      signed: hasSignatureHeaders,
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
